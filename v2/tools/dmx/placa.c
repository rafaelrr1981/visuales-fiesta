// LEA-FAR · programa de la placa RF-Nano (ATmega328P o 328PB + CH340 + nRF24L01+) para la pestaña DMX de Visuales 2.
// Recibe los canales por USB y los emite por radio a las cápsulas DMX baratas de 2,4 GHz (familia Donner, U'King, Lixada…);
// también escucha a una mesa de esa familia. Programa propio, sin bibliotecas. El formato de radio está descrito en
// github.com/carstenkoester/WirelessDMXReceiver (análisis original de juskihackery) y resumido en v2/notas/dmx.md.
//
// USB: 250 000 baudios. Mensajes en los dos sentidos: E7 · orden · largo · datos · suma (de orden, largo y datos).
//   ?                                        → I: versión, chip (0 no hay, 1 sin «+», 2 con «+»), CE, CSN, RF_SETUP, modo
//   G id canal magia altoL altoH sepL sepH pot  empieza a emitir (sep en microsegundos entre paquetes; magia 1 = 0xA0 al empezar cada cuadro)
//   D dirL dirH bytes…                       canales desde dir (0 = canal 1)
//   P (dirL dirH n hzL hzH ciclo)×0-8        parpadeo hecho aquí, exacto: hz en décimas, ciclo = parte encendida (1-255)
//   L                                        escucha: busca una mesa → V encontrada canal id magias altoL altoH ppsL ppsH y U trozo 28 bytes
//   S                                        se calla
#define F_CPU 16000000UL
#include <avr/io.h>
#include <avr/interrupt.h>
#include <util/delay.h>
#include <string.h>
#define VERSION 1
typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32;

// ---------- reloj: medios microsegundos ----------
static volatile u16 t1h;
ISR(TIMER1_OVF_vect) { t1h++; }
static u32 ahora(void) { u8 s = SREG; cli(); u16 l = TCNT1, h = t1h; if ((TIFR1 & _BV(TOV1)) && l < 0x8000) h++; SREG = s; return ((u32)h << 16) | l; }

// ---------- USB ----------
static volatile u8 rx[256], rxh; static u8 rxt; static u8 txb[128]; static volatile u8 txh, txt;
ISR(USART_RX_vect) { rx[rxh++] = UDR0; }
ISR(USART_UDRE_vect) { if (txt == txh) { UCSR0B &= ~_BV(UDRIE0); return; } UDR0 = txb[txt]; txt = (txt + 1) & 127; }
static void pon(u8 c) { u8 n = (txh + 1) & 127; while (n == txt) ; txb[txh] = c; txh = n; UCSR0B |= _BV(UDRIE0); }
static u8 hueco(void) { return (txt - txh - 1) & 127; }
static void manda(u8 o, const u8 *d, u8 n) { u8 s = o + n; pon(0xE7); pon(o); pon(n); while (n--) { s += *d; pon(*d++); } pon(s); }

// ---------- radio ----------
static volatile u8 *pCe, *pCs; static u8 bCe, bCs, ce, csn, chip, setup;
static const u8 PARES[][2] = { { 10, 9 }, { 9, 10 }, { 7, 8 }, { 8, 7 } };   // CE y CSN según la versión de la placa
static void pin(u8 n, volatile u8 **p, u8 *b) { if (n < 8) { *p = &PORTD; *b = _BV(n); DDRD |= *b; } else { *p = &PORTB; *b = _BV(n - 8); DDRB |= *b; } }
static u8 spi(u8 v) { SPDR = v; while (!(SPSR & _BV(SPIF))) ; return SPDR; }
#define CS0 (*pCs &= ~bCs)
#define CS1 (*pCs |= bCs)
#define CE0 (*pCe &= ~bCe)
#define CE1 (*pCe |= bCe)
static u8 lee(u8 r) { CS0; spi(r); u8 v = spi(0xFF); CS1; return v; }
static void esc(u8 r, u8 v) { CS0; spi(0x20 | r); spi(v); CS1; }
static void cmd(u8 c) { CS0; spi(c); CS1; }
static void dir5(u8 r, u8 ch, u8 id) { CS0; spi(0x20 | r); spi(ch); spi(id); spi(~ch); spi(~id); spi(ch + id); CS1; }
static u8 busca(void) {
  DDRB |= _BV(2) | _BV(3) | _BV(5); DDRB &= ~_BV(4); SPCR = _BV(SPE) | _BV(MSTR); SPSR = _BV(SPI2X);   // 8 MHz
  for (u8 i = 0; i < 4; i++) { ce = PARES[i][0]; csn = PARES[i][1]; pin(ce, &pCe, &bCe); pin(csn, &pCs, &bCs); CE0; CS1; _delay_ms(2);
    esc(0x03, 3); esc(0x05, 0x4C); if (lee(0x05) == 0x4C && lee(0x03) == 3) { esc(0x05, 0x23); if (lee(0x05) == 0x23) { esc(0x06, 0x26); setup = lee(0x06); return setup & 0x20 ? 2 : 1; } } CE1; CE0; }
  ce = csn = 0; return 0; }
static void base(u8 ch, u8 pot) { CE0; esc(0x00, 0x0C); esc(0x01, 0); esc(0x02, 1); esc(0x03, 3); esc(0x04, 0); esc(0x05, ch); esc(0x06, 0x20 | ((pot & 3) << 1)); esc(0x1C, 0); esc(0x1D, 0); esc(0x11, 32); esc(0x12, 32); cmd(0xE1); cmd(0xE2); esc(0x07, 0x70); }

// ---------- emitir ----------
static u8 uni[512]; static u8 modo, id = 1, canal = 78, magia, pot = 3, sigue, npk = 19, volando; static u16 alto = 512, sep = 1850; static u32 tEnv, tUsb, urge;
static struct { u16 d; u8 n, on; u32 a, b, t; u16 hz; u8 ci; } P[8]; static u8 nP;
#define MS 2000UL
static void emite(void) { base(canal, pot); dir5(0x10, canal, id); esc(0x00, 0x0E); _delay_ms(5); volando = 0; sigue = 0; urge = 0; tEnv = ahora(); modo = 1; }
static u32 toca(u16 d, u8 n) { u32 m = 0; for (u8 p = d / 28; p <= (d + n - 1) / 28 && p < npk; p++) m |= 1UL << p; return m; }
static void envia(u8 p) { u8 b[28]; u16 s = p * 28; for (u8 i = 0; i < 28; i++) { u16 c = s + i; if (c >= 512) c -= 512; b[i] = uni[c]; }
  for (u8 k = 0; k < nP; k++) if (!P[k].on) for (u8 i = 0; i < 28; i++) { u16 c = s + i; if (c >= 512) c -= 512; if (c >= P[k].d && c < P[k].d + P[k].n) b[i] = 0; }
  CS0; spi(0xA0); spi(magia && !p ? 0xA0 : 0x80); spi(p); spi(alto & 255); spi(alto >> 8); for (u8 i = 0; i < 28; i++) spi(b[i]); CS1; CE1; _delay_us(15); CE0; volando = 1; }
static void pasoEmite(u32 t) {
  for (u8 k = 0; k < nP; k++) if ((int32_t)(t - P[k].t) >= 0) { P[k].on ^= 1; P[k].t += P[k].on ? P[k].a : P[k].b; if ((int32_t)(t - P[k].t) > 0) P[k].t = t + (P[k].on ? P[k].a : P[k].b); urge |= toca(P[k].d, P[k].n); }
  if (volando) { if (lee(0x07) & 0x20) { esc(0x07, 0x70); volando = 0; } else if (t - tEnv > 8 * MS) { cmd(0xE1); esc(0x07, 0x70); volando = 0; } else return; }
  if (t - tEnv < (urge ? 0 : (u32)sep * 2)) return;
  if (t - tUsb > 2500 * MS) { if (t - tUsb > 3000 * MS) { modo = 0; return; } memset(uni, 0, 512); nP = 0; }   // se cerró la app: a negro y silencio
  u8 p; if (urge) { p = 0; while (!(urge >> p & 1)) p++; urge &= ~(1UL << p); } else { p = sigue; if (++sigue >= npk) sigue = 0; }
  tEnv = t; envia(p); }

// ---------- escuchar una mesa ----------
static u8 eCh, eG, fijo, mags; static u16 cuenta, eAlto; static u32 tE, tV;
static void oye(void) { base(eCh, 3); dir5(0x0A, eCh, eG * 2 + 1); dir5(0x0B, eCh, eG * 2 + 2); esc(0x02, eG == 3 ? 1 : 3); esc(0x00, 0x0F); CE1; tE = ahora(); }
static void pasoOye(u32 t) {
  if (!(lee(0x17) & 1)) { u8 b[33]; u8 st = lee(0x07); u8 pipe = st >> 1 & 7; CS0; spi(0x61); for (u8 i = 0; i < 32; i++) b[i] = spi(0xFF); CS1; esc(0x07, 0x40);
    if ((b[0] == 0x80 || b[0] == 0xA0) && b[1] < 19) { u8 q = eG * 2 + 1 + (pipe == 1); mags |= b[0] == 0xA0 ? 2 : 1; eAlto = b[2] | b[3] << 8; cuenta++; tE = t;
      if (!fijo) { fijo = 1; id = q; cuenta = 1; tV = t; memset(uni, 0, 512); }
      u16 s = b[1] * 28; u8 cambia = 0; for (u8 i = 0; i < 28 && s + i < 512; i++) if (uni[s + i] != b[4 + i]) { uni[s + i] = b[4 + i]; cambia = 1; }
      if (cambia && hueco() > 36) { b[3] = b[1]; manda('U', b + 3, 29); } else if (cambia) uni[s] = ~b[4]; }
    return; }
  if (fijo) { if (t - tV > 500 * MS) { u16 pps = cuenta * 2; u8 v[8] = { 1, eCh, id, mags, eAlto, eAlto >> 8, pps, pps >> 8 }; manda('V', v, 8); cuenta = 0; tV = t; }
    if (t - tE > 1500 * MS) { u8 v[8] = { 0 }; manda('V', v, 8); fijo = 0; oye(); } return; }
  if (t - tE > 5 * MS) { if (++eG > 3) { eG = 0; if (++eCh > 125) eCh = 0; if (!(eCh & 15)) { u8 v[8] = { 0, eCh }; manda('V', v, 8); } } oye(); } }

// ---------- órdenes ----------
static void info(void) { u8 v[6] = { VERSION, chip, ce, csn, setup, modo }; manda('I', v, 6); }
static void orden(u8 o, u8 *d, u8 n) {
  if (o == '?') { info(); return; }
  if (o == 'S') { CE0; modo = 0; return; }
  if (!chip) return;
  if (o == 'D' && n > 2) { u16 a = d[0] | d[1] << 8; for (u8 i = 2; i < n && a < 512; i++) uni[a++] = d[i]; }
  else if (o == 'G' && n >= 8) { id = d[0]; canal = d[1] > 125 ? 125 : d[1]; magia = d[2]; alto = d[3] | d[4] << 8; if (alto < 1 || alto > 512) alto = 512; npk = (alto + 27) / 28; sep = d[5] | d[6] << 8; pot = d[7]; if (modo == 2) memset(uni, 0, 512); emite(); info(); }
  else if (o == 'P') { u8 k = 0; u32 t = ahora(); for (; k < 8 && n >= 6; k++, d += 6, n -= 6) { u16 a = d[0] | d[1] << 8, hz = d[3] | d[4] << 8; if (hz < 1) hz = 1; u8 ci = d[5] ? d[5] : 128, igual = k < nP && P[k].d == a && P[k].n == d[2] && P[k].hz == hz && P[k].ci == ci; if (igual) continue;
      u8 vivo = k < nP && P[k].d == a && P[k].n == d[2]; u32 T = 20000000UL / hz; P[k].d = a; P[k].n = d[2]; P[k].hz = hz; P[k].ci = ci; P[k].a = (T >> 8) * ci + (((T & 255) * ci) >> 8); P[k].b = T - P[k].a; if (!vivo) { P[k].on = 0; P[k].t = t; } else if ((int32_t)(P[k].t - t) > (int32_t)T) P[k].t = t + T / 2; }
    for (u8 i = k; i < nP; i++) urge |= toca(P[i].d, P[i].n);
    nP = k; }
  else if (o == 'L') { modo = 2; fijo = 0; mags = 0; eCh = 0; eG = 0; memset(uni, 0, 512); oye(); } }
static u8 fE, fO, fN, fI, fS, fD[132];
static void entra(u8 c) { switch (fE) {
  case 0: if (c == 0xE7) fE = 1; return;
  case 1: fO = fS = c; fE = 2; return;
  case 2: fN = c; fS += c; fI = 0; fE = c > 131 ? 0 : c ? 3 : 4; return;
  case 3: fD[fI++] = c; fS += c; if (fI == fN) fE = 4; return;
  default: fE = 0; if (c == fS) { tUsb = ahora(); orden(fO, fD, fN); } } }

int main(void) {
  TCCR1A = 0; TCCR1B = _BV(CS11); TIMSK1 = _BV(TOIE1);
  UBRR0 = 7; UCSR0A = _BV(U2X0); UCSR0C = _BV(UCSZ01) | _BV(UCSZ00); UCSR0B = _BV(RXEN0) | _BV(TXEN0) | _BV(RXCIE0);
  PORTD |= _BV(0); sei(); _delay_ms(20); chip = busca(); info();
  for (;;) { u8 k = 64; while (rxt != rxh && k--) entra(rx[rxt++]); u32 t = ahora(); if (modo == 1) pasoEmite(t); else if (modo == 2) pasoOye(t); } }
