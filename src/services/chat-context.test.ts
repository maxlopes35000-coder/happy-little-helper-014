import { expect, it } from 'vitest';
import { buildChatContext } from './chat-context';
it('empty orders and campaigns do not gate general conversation', () => { const facts=buildChatContext({periodLabel:'30 dias',orders:[],campaigns:[],products:[]},false); expect(facts.facts).toEqual([]); expect(facts.sufficient).toBe(false); });
it('failed read never becomes a zero business fact', () => { const facts=buildChatContext({periodLabel:'30 dias',orders:[],campaigns:[],products:[]},true); expect(facts.facts).toEqual([]); expect(facts.gaps).toEqual(['Dados operacionais não verificados nesta resposta; a conversa geral continua disponível.']); });
