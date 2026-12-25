// Banco de pruebas de placa.c: el ATmega328P simulado (simavr) con una radio nRF24L01+ de mentira en su SPI.
// Hace falta simavr recién compilado (la versión 1.6 de Ubuntu tarda 100 µs en cada byte de la radio): ver prueba.sh.
//   gcc -O2 banco.c -o /tmp/banco -lsimavr -lelf && /tmp/banco /tmp/placa.elf CE CSN plus prueba
// La radio de mentira comprueba lo que comprobaría una cápsula: dirección, velocidad, CRC y formato; no usa nada del código de la placa.
#include <sim_avr.h>
#include <sim_elf.h>
#include <avr_ioport.h>
#include <avr_spi.h>
#include <avr_uart.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <time.h>
typedef unsigned char u8;
static avr_t *avr; static u8 R[0x20], A10[5], A0[5], A1[5], tx[3][32], rx[3][33], ntx, nrx, plus, cs = 1, ce, k, cmdo, reg, mal; static int CE, CSN; static avr_irq_t *miso, *uin;
static long env, malos; static u8 cap[512], magias; static int altoV; static double tCap, tPrim, dMin = 1e9, dMax; static int vig = -1; static u8 vVal; static double vT[4000]; static int vN;
static double seg(void) { return (double)avr->cycle / 16e6; }
static u8 cola[8192]; static int cw, cr; static u8 in[70000]; static int nin;
// ---- la cápsula ----
static void capsula(u8 *p) { u8 c = R[5], *d = A10; double t = seg(); int ok = d[2] == (u8)~d[0] && d[3] == (u8)~d[1] && d[4] == (u8)(d[0] + d[1]) && d[0] == c && d[1] >= 1 && d[1] <= 7 && (R[6] & 0x28) == 0x20 && (R[0] & 0x0F) == 0x0E && !R[1] && !(R[4] & 15) && R[3] == 3 && (p[0] == 0x80 || p[0] == 0xA0) && p[1] < 19;
  if (!ok) { malos++; return; } if (env) { double q = t - tCap; if (q < dMin) dMin = q; if (q > dMax) dMax = q; } else tPrim = t; env++; tCap = t; magias |= p[0] == 0xA0 ? 2 : 1; altoV = p[2] | p[3] << 8; int s = p[1] * 28; for (int i = 0; i < 28; i++) cap[(s + i) % 512] = p[4 + i];
  if (vig >= 0 && vig >= s && vig < s + 28) { u8 v = p[4 + vig - s]; if (v != vVal && vN < 4000) { vVal = v; vT[vN++] = t; } } }
static avr_cycle_count_t acaba(avr_t *a, avr_cycle_count_t w, void *p) { (void)a; (void)w; (void)p; if (ntx) { capsula(tx[0]); memmove(tx[0], tx[1], 64); ntx--; R[7] |= 0x20; } return 0; }
static u8 est(void) { u8 pi = nrx ? rx[0][32] : 7; return (R[7] & 0x70) | pi << 1; }
static u8 *dirs(u8 r) { return r == 0x10 ? A10 : r == 0x0A ? A0 : r == 0x0B ? A1 : 0; }
static void byte(struct avr_irq_t *irq, uint32_t v, void *p) { (void)irq; (void)p; u8 o = 0xFF; if (cs) return;
  if (!k) { cmdo = v; reg = v & 0x1F; o = est(); if (v == 0xE1) ntx = 0; if (v == 0xE2) nrx = 0; if (v == 0xA0 && ntx < 3) memset(tx[ntx], 0, 32); }
  else if ((cmdo & 0xE0) == 0x20) { u8 *d = dirs(reg); if (d) { if (k <= 5) d[k - 1] = v; } else if (reg == 7) R[7] &= ~(v & 0x70); else if (reg == 6) R[6] = plus ? v : v & ~0x20; else R[reg] = v; }
  else if ((cmdo & 0xE0) == 0) { u8 *d = dirs(reg); o = d ? d[k - 1] : reg == 0x17 ? (nrx ? 0 : 1) | (ntx ? 0 : 0x10) : R[reg]; }
  else if (cmdo == 0xA0 && k <= 32) { tx[ntx][k - 1] = v; if (k == 32) ntx++; }
  else if (cmdo == 0x61 && k <= 32) { o = nrx ? rx[0][k - 1] : 0; if (k == 32 && nrx) { memmove(rx[0], rx[1], 66); nrx--; } }
  k++; avr_raise_irq(miso, o); }
static void pata(struct avr_irq_t *irq, uint32_t v, void *p) { (void)irq; int n = (int)(long)p; if (n == CSN) { cs = v; k = 0; } if (n == CE) { if (v && !ce && (R[0] & 3) == 2 && ntx) avr_cycle_timer_register_usec(avr, 1410, acaba, 0); ce = v; } }
static int tubo; static void sale(struct avr_irq_t *irq, uint32_t v, void *p) { (void)irq; (void)p; if (tubo) { u8 b = v; if (write(1, &b, 1) < 1) exit(0); return; } if (nin < (int)sizeof in) in[nin++] = v; }
static avr_cycle_count_t dale(avr_t *a, avr_cycle_count_t w, void *p) { (void)a; (void)p; if (cr < cw) avr_raise_irq(uin, cola[cr++]); return w + 640; }   // 250 000 baudios
static void manda(u8 o, const u8 *d, int n) { u8 s = o + n; cola[cw++] = 0xE7; cola[cw++] = o; cola[cw++] = n; for (int i = 0; i < n; i++) { cola[cw++] = d[i]; s += d[i]; } cola[cw++] = s; }
static void corre(double s) { double f = seg() + s; while (seg() < f) { int e = avr_run(avr); if (e == cpu_Done || e == cpu_Crashed) { printf("SE PARÓ %d\n", e); exit(2); } } }
// mensajes de la placa a la app
static int ult(u8 o, u8 *d) { int r = -1; for (int i = 0; i + 3 < nin; ) { if (in[i] != 0xE7) { i++; continue; } int n = in[i + 2]; if (i + 3 + n >= nin) break; u8 s = in[i + 1] + n; for (int j = 0; j < n; j++) s += in[i + 3 + j]; if (s != in[i + 3 + n]) { mal++; i++; continue; } if (in[i + 1] == o) { memcpy(d, in + i + 3, n); r = n; } i += 4 + n; } return r; }
// ---- una mesa ----
static u8 mesa[512], mCh, mId; static int mP; static avr_cycle_count_t emiteMesa(avr_t *a, avr_cycle_count_t w, void *p) { (void)a; (void)p; int rxOn = ce && (R[0] & 3) == 3; if (rxOn && R[5] == mCh && (R[6] & 0x28) == 0x20) { u8 d[5] = { mCh, mId, ~mCh, ~mId, mCh + mId }; int pi = (R[2] & 1) && !memcmp(d, A0, 5) ? 0 : (R[2] & 2) && !memcmp(d, A1, 5) ? 1 : -1; if (pi >= 0 && nrx < 3) { u8 *b = rx[nrx++]; b[0] = mP ? 0x80 : 0xA0; b[1] = mP; b[2] = 0; b[3] = 2; for (int i = 0; i < 28; i++) b[4 + i] = mesa[(mP * 28 + i) % 512]; b[32] = pi; R[7] |= 0x40; } } mP = (mP + 1) % 19; return w + 29600; }
static int bien(const char *q, int c) { printf("%s %s\n", c ? "  bien " : "  MAL  ", q); return !c; }
int main(int c, char **v) {
  if (c < 6) return 1;
  CE = atoi(v[2]); CSN = atoi(v[3]); plus = atoi(v[4]); elf_firmware_t fw = { 0 }; if (elf_read_firmware(v[1], &fw)) return 1; avr = avr_make_mcu_by_name("atmega328p"); avr_init(avr); fw.frequency = 16000000; avr_load_firmware(avr, &fw); int f = 0;
  uint32_t fl = 0; avr_ioctl(avr, AVR_IOCTL_UART_GET_FLAGS('0'), &fl); fl &= ~(AVR_UART_FLAG_STDIO | AVR_UART_FLAG_POLL_SLEEP); avr_ioctl(avr, AVR_IOCTL_UART_SET_FLAGS('0'), &fl);
  miso = avr_io_getirq(avr, AVR_IOCTL_SPI_GETIRQ(0), SPI_IRQ_INPUT); uin = avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT);
  avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_SPI_GETIRQ(0), SPI_IRQ_OUTPUT), byte, 0); avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUTPUT), sale, 0);
  for (int n = 0; n < 14; n++) avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_IOPORT_GETIRQ(n < 8 ? 'D' : 'B'), n < 8 ? n : n - 8), pata, (void *)(long)n);
  avr_cycle_timer_register(avr, 640, dale, 0);
  // «tubo»: el puerto serie va por la entrada y la salida estándar, a tiempo real, y cada 50 ms se escribe por la de errores lo que tiene la cápsula (cadena.mjs)
  if (!strcmp(v[5], "tubo")) { tubo = 1; fcntl(0, F_SETFL, O_NONBLOCK); struct timespec a, z; clock_gettime(CLOCK_MONOTONIC, &a); double sig = 0; long e0 = 0; vig = 0; for (;;) { if (cr == cw) cr = cw = 0; if (cw < 4096) { int r = read(0, cola + cw, 4096); if (!r) return 0; if (r > 0) cw += r; } corre(0.001); clock_gettime(CLOCK_MONOTONIC, &z); double real = z.tv_sec - a.tv_sec + (z.tv_nsec - a.tv_nsec) / 1e9; if (seg() > real) usleep((seg() - real) * 1e6);
      if (seg() > sig) { double hz = vN > 3 ? (vN - 1) / 2. / (vT[vN - 1] - vT[0]) : 0; fprintf(stderr, "{\"id\":%d,\"canal\":%d,\"alto\":%d,\"pps\":%.0f,\"malos\":%ld,\"hz\":%.1f,\"cap\":[", A10[1], R[5], altoV, (env - e0) / 0.05, malos, hz); for (int i = 0; i < 512; i++) fprintf(stderr, i ? ",%d" : "%d", cap[i]); fprintf(stderr, "]}\n"); e0 = env; if (vN > 3 && vT[vN - 1] - vT[0] > 0.2) vN = 0; else if (vN && seg() - vT[vN - 1] > 0.3) vN = 0; sig = seg() + 0.05; } } }
  u8 d[256]; const char *pr = v[5]; corre(0.08); int n = ult('I', d); printf("placa CE %d CSN %d, chip %s: %s\n", CE, CSN, plus ? "con +" : "sin +", pr); f += bien("se presenta por USB", n == 6 && d[0] == 1);
  if (!strcmp(pr, "nada")) return f + bien("dice que no hay radio", d[1] == 0);
  f += bien("encuentra las patillas y el tipo de chip", d[2] == CE && d[3] == CSN && d[1] == (plus ? 2 : 1)); if (!plus) return f;
  if (!strcmp(pr, "emite")) { u8 g[8] = { 2, 78, 0, 0, 2, 1850 & 255, 1850 >> 8, 3 }; manda('G', g, 8); u8 q[130]; for (int a = 0; a < 512; a += 128) { q[0] = a; q[1] = a >> 8; for (int i = 0; i < 128; i++) q[2 + i] = (a + i) * 7 + 3; manda('D', q, 130); } corre(0.3); int ok = 1; for (int i = 0; i < 512; i++) ok &= cap[i] == (u8)(i * 7 + 3); f += bien("los 512 canales llegan a la cápsula idénticos", ok && !malos); f += bien("grupo y canal de radio", A10[1] == 2 && R[5] == 78 && altoV == 512 && magias == 1);
    env = 0; dMin = 1e9; dMax = 0; for (int i = 0; i < 60; i++) { q[0] = q[1] = 0; q[2] = i; manda('D', q, 130); corre(1 / 60.); } printf("       %.0f paquetes/s, separación %.2f a %.2f ms\n", env / (seg() - tPrim), dMin * 1e3, dMax * 1e3); f += bien("sigue el ritmo recibiendo 60 cuadros por segundo", env > 520 && dMax < 0.0025 && !malos);
    corre(2.6); int z = 1; for (int i = 0; i < 512; i++) z &= !cap[i]; f += bien("si la app se cierra, a negro", z); corre(1); long e = env; corre(0.3); f += bien("y luego se calla", env == e); }
  if (!strncmp(pr, "hz", 2)) { double hz = atof(pr + 2); int ra = 56; u8 g[8] = { 1, 78, 1, ra, 0, 1420 & 255, 1420 >> 8, 3 }; manda('G', g, 8); u8 q[58] = { 0 }; memset(q + 2, 200, 56); manda('D', q, 58); int h = hz * 10; u8 p[6] = { 3, 0, 4, h, h >> 8, 128 }; manda('P', p, 6); vig = 4; corre(0.2); vN = 0; for (int i = 0; i < 20; i++) { manda('D', q, 58); manda('P', p, 6); corre(0.05); } double T = vT[vN - 1] - vT[0]; double m = (vN - 1) / 2. / T; printf("       pedido %.0f Hz, en el aire %.2f Hz (%d cambios)\n", hz, m, vN); f += bien("frecuencia exacta", m > hz * 0.99 && m < hz * 1.01); f += bien("los demás canales no parpadean", cap[0] == 200 && cap[2] == 200 && cap[7] == 200); manda('P', p, 0); corre(0.1); f += bien("al quitarlo queda encendido", cap[4] == 200 && cap[3] == 200 && magias == 3); }
  if (!strcmp(pr, "oye")) { mCh = 97; mId = 5; for (int i = 0; i < 512; i++) mesa[i] = i * 3; avr_cycle_timer_register(avr, 29600, emiteMesa, 0); manda('L', d, 0); corre(6); n = ult('V', d); printf("       encontrada %d, canal %d, grupo %d, magias %d, alto %d, %d paquetes/s\n", d[0], d[1], d[2], d[3], d[4] | d[5] << 8, d[6] | d[7] << 8); f += bien("encuentra la mesa, su canal y su grupo", n == 8 && d[0] == 1 && d[1] == 97 && d[2] == 5 && d[3] == 3 && (d[4] | d[5] << 8) == 512); f += bien("no pierde paquetes", (d[6] | d[7] << 8) > 520);
    nin = 0; mesa[31] = 222; corre(0.15); n = ult('U', d); f += bien("avisa al mover un fader", n == 29 && d[0] == 1 && d[4] == 222); avr_cycle_timer_cancel(avr, emiteMesa, 0); nin = 0; corre(2); n = ult('V', d); f += bien("avisa si la mesa se apaga", n == 8 && !d[0]); }
  f += bien("mensajes sin errores", !mal); return f; }
