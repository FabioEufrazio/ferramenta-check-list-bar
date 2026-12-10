import type { ChecklistModel, Task } from '../types/checklist';

export const DEFAULT_SECTORS: string[] = [
  'Equipamentos & Balcão',
  'Gelo & Copos',
  'Mise en Place & Insumos',
  'Chopeira & Biqueiras',
  'Validade / PVPS',
  'Higienização & Encerramento',
];

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeTask(sector: string, text: string, note: string): Task {
  return {
    id: generateId('task'),
    sector,
    text,
    note,
    completed: false,
  };
}

export type SeedModelPayload = Omit<ChecklistModel, 'id' | 'updatedAt'>;

export function createDefaultModels(): SeedModelPayload[] {
  return [
    {
      modelName: 'Bar & Coquetelaria — Padrão Completo',
      date: '',
      responsible: '',
      openObservations: '',
      closeObservations: '',
      openTasks: [
        makeTask(
          'Equipamentos & Balcão',
          'Ligar equipamentos e conferir temperaturas',
          'Verificar geladeiras de insumos (2°C a 5°C), freezer de copos (-18°C) e iluminação do balcão.'
        ),
        makeTask(
          'Chopeira & Biqueiras',
          'Purgar linhas de chope e conferir pressão de CO2',
          'Descartar o primeiro copo de cada torneira e validar manômetro conforme padrão da casa.'
        ),
        makeTask(
          'Gelo & Copos',
          'Preparar estação de gelo e ice bins',
          'Higienizar cubas, abastecer com gelo cubo filtrado e separar gelo britado/esferas; descartar sobras.'
        ),
        makeTask(
          'Gelo & Copos',
          'Revisar e polir cristais e copos de serviço',
          'Checar ausência de marcas d’água, trincas ou lascas; abastecer prateleiras de acesso rápido.'
        ),
        makeTask(
          'Mise en Place & Insumos',
          'Produzir sucos frescos, xaropes e guarnições do turno',
          'Espremer cítricos do dia, fatiar desidratados/frutas frescas e organizar potes com pinças.'
        ),
        makeTask(
          'Validade / PVPS',
          'Conferir etiquetas de validade e aplicar PVPS',
          'Garantir que todos os insumos abertos ou manipulados possuam etiqueta com data e validade.'
        ),
        makeTask(
          'Equipamentos & Balcão',
          'Montar praça de utensílios e biqueiras dosadoras',
          'Posicionar coqueteleiras, mixing glasses, dosadores, bailarina, coadores e tapetes de bar.'
        ),
      ],
      closeTasks: [
        makeTask(
          'Validade / PVPS',
          'Vedar, etiquetar e refrigerar insumos perecíveis',
          'Tampar sucos, xaropes, purês e guarnições; descartar itens vencidos ou fora do padrão.'
        ),
        makeTask(
          'Equipamentos & Balcão',
          'Lavar e sanitizar todos os utensílios de coquetelaria',
          'Higienizar coqueteleiras, dosadores, coadores, tábuas de corte e biqueiras dosadoras.'
        ),
        makeTask(
          'Chopeira & Biqueiras',
          'Higienizar biqueiras das torneiras e pingadeira',
          'Escovar bicos com solução sanitizante, enxaguar e colocar tampas protetoras de silicone.'
        ),
        makeTask(
          'Gelo & Copos',
          'Esvaziar, lavar e secar as cubas de gelo (ice bins)',
          'Nunca deixar gelo derretido de um dia para o outro; higienizar drenos e tampas.'
        ),
        makeTask(
          'Higienização & Encerramento',
          'Limpar bancadas, pias, ralos e piso interno do bar',
          'Remover resíduos orgânicos, aplicar detergente neutro/sanitizante e secar superfícies.'
        ),
        makeTask(
          'Higienização & Encerramento',
          'Retirar lixo orgânico e reciclável do bar',
          'Descartar sacos na área externa e higienizar lixeiras internas antes de repor sacos limpos.'
        ),
        makeTask(
          'Equipamentos & Balcão',
          'Conferir fechamento de portas térmicas e desligar luzes',
          'Garantir vedação das geladeiras, fechar cilindro de CO2 (se aplicável) e desligar iluminação.'
        ),
      ],
    },
    {
      modelName: 'Operação Enxuta — Bar Rápido',
      date: '',
      responsible: '',
      openObservations: '',
      closeObservations: '',
      openTasks: [
        makeTask(
          'Equipamentos & Balcão',
          'Conferir temperatura das geladeiras e abastecer cervejas/refrigerantes',
          'Repor bebidas seguindo PVPS (quem vence antes fica na frente).'
        ),
        makeTask(
          'Gelo & Copos',
          'Abastecer cuba de gelo e organizar copos limpos',
          'Conferir estoque mínimo de gelo para o pico do movimento.'
        ),
        makeTask(
          'Mise en Place & Insumos',
          'Separar frutas, xaropes, guardanapos e canudos no balcão',
          'Deixar a estação pronta 15 minutos antes da abertura da casa.'
        ),
      ],
      closeTasks: [
        makeTask(
          'Validade / PVPS',
          'Guardar insumos na geladeira e conferir etiquetas',
          'Descartar frutas cortadas que não suportam o próximo turno.'
        ),
        makeTask(
          'Higienização & Encerramento',
          'Lavar utensílios, higienizar bancada/pia e retirar o lixo',
          'Deixar a pia livre de louça suja e o balcão seco.'
        ),
        makeTask(
          'Equipamentos & Balcão',
          'Conferir portas das geladeiras fechadas e apagar luzes do bar',
          'Checar travas e equipamentos antes de encerrar o expediente.'
        ),
      ],
    },
  ];
}
