import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'

import type { ProcessoComPrazo } from '../../types/controle'
import { useTheme } from '../../contexts/ThemeContext'

const cores: Record<string, string> = {
  'Dentro do Prazo': '#16A34A',
  Atenção: '#EAB308',
  Alerta: '#F97316',
  Atraso: '#DC2626',
  Pendente: '#64748B',
}

type GraficoStatusProps = {
  dados: ProcessoComPrazo[]
}

export function GraficoStatus({ dados }: GraficoStatusProps) {
  const { isDark } = useTheme()

  const status = Object.entries(cores)
    .map(([nome, cor]) => ({
      name: nome,
      value: dados.filter((item) => item.farol === nome).length,
      cor,
    }))
    .filter((item) => item.value > 0)

  const dentroDoPrazo = dados.filter((item) => item.farol === 'Dentro do Prazo').length
  const pctNoPrazo = dados.length > 0 ? Math.round((dentroDoPrazo / dados.length) * 100) : 0

  return (
    <div className="relative flex min-h-[260px] flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-[#1B4478] dark:bg-[#091F3D]">
      <h3 className="mb-1 text-center text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-blue-100">
        Distribuição por status
      </h3>

      {dados.length > 0 ? (
        <div className="relative h-[225px] w-full">
          {/* Centro do Donut: % No Prazo */}
          <div className="pointer-events-none absolute inset-y-0 left-0 flex w-[62%] flex-col items-center justify-center sm:w-[64%]">
            <span className="text-xl font-extrabold text-slate-800 dark:text-white">
              {pctNoPrazo}%
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-blue-200/70">
              No Prazo
            </span>
          </div>

          <ResponsiveContainer width="100%" height={225}>
            <PieChart>
              <Pie
                data={status}
                dataKey="value"
                nameKey="name"
                cx="42%"
                cy="50%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={2}
              >
                {status.map((item) => (
                  <Cell key={item.name} fill={item.cor} stroke="none" />
                ))}
              </Pie>

              <Tooltip
                formatter={(value) => [`${value ?? 0} processo(s)`, 'Quantidade']}
                contentStyle={{
                  background: isDark ? '#091F3D' : '#FFFFFF',
                  border: isDark ? '1px solid #1E4A7D' : '1px solid #CBD5E1',
                  borderRadius: '8px',
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  fontSize: '12px',
                }}
              />

              <Legend
                verticalAlign="middle"
                align="right"
                layout="vertical"
                formatter={(value) => {
                  const item = status.find((s) => s.name === value)
                  return `${value} (${item?.value ?? 0})`
                }}
                wrapperStyle={{
                  color: isDark ? '#CBD5E1' : '#334155',
                  fontSize: '11px',
                  fontWeight: 500,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-slate-400 dark:text-slate-500">
          Nenhum processo encontrado.
        </p>
      )}
    </div>
  )
}
