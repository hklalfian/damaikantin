"use client"

interface RevenueStream {
  category: string
  label: string
  revenue: number
  percentage: number
  icon: string
  color: string
}

interface RevenueStreamsProps {
  streams: RevenueStream[]
}

export function RevenueStreams({ streams }: RevenueStreamsProps) {
  const total = streams.reduce((sum, s) => sum + s.revenue, 0)

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-[var(--foreground)]">Revenue Streams</h3>
          <p className="text-sm text-[var(--muted-foreground)]">By business category</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-[var(--foreground)]">
            Rp {total.toLocaleString("id-ID")}
          </p>
          <p className="text-sm text-[var(--muted-foreground)]">Total Revenue</p>
        </div>
      </div>
      
      <div className="space-y-4">
        {streams.map((stream) => (
          <div key={stream.category} className="group">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{stream.icon}</span>
                <div>
                  <p className="font-medium text-[var(--foreground)]">{stream.label}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{stream.category}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-[var(--foreground)]">
                  Rp {stream.revenue.toLocaleString("id-ID")}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">{stream.percentage}%</p>
              </div>
            </div>
            <div className="w-full bg-[var(--muted)] rounded-full h-2">
              <div 
                className="h-2 rounded-full transition-all duration-500" 
                style={{ 
                  width: `${stream.percentage}%`,
                  backgroundColor: stream.color
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
