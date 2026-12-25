// El procesador con el gestor de arranque de Arduino dentro, para probar la grabadora de dmx-salida.js (la usa graba.mjs).
// Lo que entra por la entrada estándar llega a su puerto serie y lo que contesta sale por la salida.
#include <sim_avr.h>
#include <sim_hex.h>
#include <avr_uart.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <fcntl.h>
#include <string.h>
#include <time.h>
static avr_t *avr; static avr_irq_t *uin; static int libre = 1;
static void sale(struct avr_irq_t *i, uint32_t v, void *p) { (void)i; (void)p; unsigned char c = v; if (write(1, &c, 1) < 0) exit(0); }
static void xon(struct avr_irq_t *i, uint32_t v, void *p) { (void)i; (void)v; libre = p != 0; }
int main(int c, char **v) { if (c < 2) return 1; avr = avr_make_mcu_by_name("atmega328p"); avr_init(avr); avr->frequency = 16000000; memset(avr->flash, 0xff, avr->flashend + 1); uint32_t base, n; uint8_t *b = read_ihex_file(v[1], &n, &base); if (!b) return 1; memcpy(avr->flash + base, b, n); avr->pc = base; avr->codeend = avr->flashend; avr->reset_pc = base;
  avr->data[0x54] = 2;   // viene de un reinicio por la patilla RESET, como al abrir el puerto
  uint32_t f = 0; avr_ioctl(avr, AVR_IOCTL_UART_GET_FLAGS('0'), &f); f &= ~(AVR_UART_FLAG_STDIO | AVR_UART_FLAG_POLL_SLEEP); avr_ioctl(avr, AVR_IOCTL_UART_SET_FLAGS('0'), &f);
  uin = avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_INPUT); avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUTPUT), sale, 0); avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUT_XON), xon, (void *)1); avr_irq_register_notify(avr_io_getirq(avr, AVR_IOCTL_UART_GETIRQ('0'), UART_IRQ_OUT_XOFF), xon, 0);
  fcntl(0, F_SETFL, O_NONBLOCK); struct timespec a, z; clock_gettime(CLOCK_MONOTONIC, &a); unsigned char q; int hay = 0;
  for (;;) { for (int i = 0; i < 2000; i++) { int s = avr_run(avr); if (s == cpu_Done || s == cpu_Crashed) { fprintf(stderr, "se paró\n"); return 2; } }
    if (!hay) { int r = read(0, &q, 1); if (r == 0) return 0; hay = r == 1; } if (hay && libre) { avr_raise_irq(uin, q); hay = 0; }
    clock_gettime(CLOCK_MONOTONIC, &z); double real = z.tv_sec - a.tv_sec + (z.tv_nsec - a.tv_nsec) / 1e9, sim = avr->cycle / 16e6; if (sim > real) usleep((sim - real) * 1e6); } }
