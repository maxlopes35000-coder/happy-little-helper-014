import { describe, it, expect } from 'vitest';
import { posicaoSegura, cruza, comFolga } from './zonas';
import { duracaoViagem, chanceViagem, caminho, meiosPermitidos } from './trajeto';

const tela = { w: 1280, h: 800 }, corpo = { w: 92, h: 108 };

describe('PROMAX zonas', () => {
  it('fica onde pediu se está livre', () => {
    expect(posicaoSegura({ x: 1170, y: 600 }, [], tela, corpo)).toEqual({ x: 1170, y: 600, discreto: false });
  });
  it('sai de cima de um campo de texto', () => {
    const campo = { x: 1100, y: 580, w: 170, h: 40 };
    const p = posicaoSegura({ x: 1170, y: 570 }, [campo], tela, corpo);
    expect(cruza({ ...p, ...corpo }, comFolga(campo))).toBe(false);
  });
  it('sem lugar livre vira discreto no canto', () => {
    expect(posicaoSegura({ x: 0, y: 0 }, [{ x: 0, y: 0, w: 1280, h: 800 }], tela, corpo).discreto).toBe(true);
  });
});

describe('PROMAX trajeto', () => {
  it('duração entre 0,6 e 2,5 s', () => {
    expect(duracaoViagem({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(600);
    expect(duracaoViagem({ x: 0, y: 0 }, { x: 5000, y: 0 })).toBe(2500);
  });
  it('chance de viajar de 30 % a 60 %', () => {
    expect(chanceViagem(0)).toBeCloseTo(0.3);
    expect(chanceViagem(120000)).toBeCloseTo(0.6);
  });
  it('caminho vai pela faixa de baixo, nunca pelo centro', () => {
    const c = caminho({ x: 10, y: 100 }, { x: 1170, y: 300 }, tela, corpo);
    expect(c[1]!.y).toBe(682); expect(c[2]!.y).toBe(682);
  });
  it('fixado, estático ou fraco limitam a viagem', () => {
    expect(meiosPermitidos('alta', true)).toEqual([]);
    expect(meiosPermitidos('estatica', false)).toEqual([]);
    expect(meiosPermitidos('baixa', false)).toEqual(['teleporte']);
  });
});
