"use client";

import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import type { YearPoint } from "@/lib/types";
import { formatYen } from "@/lib/calculator";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
);

export default function LifeChart({
  series,
  lang,
}: {
  series: YearPoint[];
  lang: "ja" | "en";
}) {
  const data = useMemo(
    () => ({
      labels: series.map((p) => String(p.age)),
      datasets: [
        {
          label: lang === "ja" ? "年間支出" : "Annual spending",
          data: series.map((p) => p.annual),
          backgroundColor: "rgba(17, 24, 39, 0.85)",
          borderRadius: 4,
          barThickness: "flex" as const,
          maxBarThickness: 16,
        },
      ],
    }),
    [series, lang],
  );

  return (
    <div className="w-full h-64 md:h-80">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: "#111827",
              padding: 10,
              callbacks: {
                title: (items) =>
                  `${items[0].label}${lang === "ja" ? "歳" : " yrs old"}`,
                label: (c) => `  ${formatYen(Number(c.parsed.y), lang)}`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                color: "#6b7280",
                autoSkip: true,
                maxTicksLimit: 10,
              },
            },
            y: {
              grid: { color: "#f1f5f9" },
              ticks: {
                color: "#6b7280",
                callback: (v) => formatYen(Number(v), lang),
              },
              beginAtZero: true,
            },
          },
        }}
      />
    </div>
  );
}
