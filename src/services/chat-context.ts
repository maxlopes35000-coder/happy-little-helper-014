import { buildDiagnosisFacts, type DiagnosisFacts } from './ninja-ai-diagnosis';
type Inputs = Parameters<typeof buildDiagnosisFacts>[0];
/** Any failed operational read makes business facts unverified, not zero; conversation can continue. */
export function buildChatContext(input: Inputs, failed: boolean): DiagnosisFacts {
 return failed ? { facts: [], currency: null, sufficient: false, gaps: ['Dados operacionais não verificados nesta resposta; a conversa geral continua disponível.'] } : buildDiagnosisFacts(input);
}
