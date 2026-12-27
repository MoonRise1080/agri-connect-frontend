import { useEffect, useRef, useState } from "react";
import { LineChart } from "@mui/x-charts";
import { useTheme } from "@/context/themeContext";
import { ADMIN_STATS_DAYS } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";
import { xTickLabelInterval } from "../chartTicks";
import { fillTemplate, formatAxisDate, formatCount, seriesTotal } from "../format";
import { ADMIN_HELPER_TEXT } from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";

// Existing palette accents (brand-600, harvest-500, sky-500) — clear in both modes.
const COLORS = { green: "#16a34a", amber: "#f59e0b", sky: "#0ea5e9" };
// Axis text = gray-600 tokens (a touch darker than before), grid = gray-200, per mode.
const LIGHT_AXIS = { axis: "#4b5563", grid: "#e5e7eb" };
const DARK_AXIS = { axis: "#c0c7d0", grid: "#2a3544" };
// 13px axis ticks with tabular digits so the small labels stay legible and aligned.
const TICK_LABEL_STYLE = (fill) => ({
  fill,
  fontSize: 13,
  fontVariantNumeric: "tabular-nums",
});

/** Measures the chart wrapper so the x-axis tick density follows the real chart width. */
function useContainerWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

function counts(series) {
  return (series ?? []).map((point) => Number(point?.count) || 0);
}

function TrendChart({ labels, series, colors }) {
  const [containerRef, width] = useContainerWidth();

  return (
    <div ref={containerRef} className="min-w-0">
      <LineChart
        series={series}
        xAxis={[
          {
            data: labels,
            scaleType: "point",
            height: 26,
            disableLine: true,
            disableTicks: true,
            tickLabelStyle: TICK_LABEL_STYLE(colors.axis),
            tickLabelInterval: xTickLabelInterval(labels.length, width),
          },
        ]}
        yAxis={[
          {
            width: 40,
            disableLine: true,
            disableTicks: true,
            tickLabelStyle: TICK_LABEL_STYLE(colors.axis),
            // Daily counts are whole numbers: skip fractional tick labels on small ranges.
            valueFormatter: (value) =>
              Number.isInteger(Number(value)) ? formatCount(value) : "",
          },
        ]}
        grid={{ horizontal: true }}
        hideLegend
        height={208}
        // Right margin leaves room for the last 13px x-axis label ("26 Dec") without clipping.
        margin={{ top: 8, right: 28, bottom: 0, left: 0 }}
        sx={{
          "& .MuiChartsGrid-line": { stroke: colors.grid },
          // Soft area fills under the line; the line itself keeps the full accent colour.
          "& .MuiAreaElement-root": { fillOpacity: 0.18 },
        }}
      />
    </div>
  );
}

function TrendPanel({ id, title, meta, legend, emptyText, children }) {
  return (
    <AdminPanel title={title} meta={meta} className="h-full">
      {emptyText ? (
        <AdminEmptyState className="min-h-[208px] flex-1">{emptyText}</AdminEmptyState>
      ) : (
        <>
          {legend && (
            <ul className={`mb-3 flex flex-wrap gap-x-4 gap-y-1 font-medium ${ADMIN_HELPER_TEXT}`}>
              {legend.map((item) => (
                <li key={item.label} className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  {item.label}
                </li>
              ))}
            </ul>
          )}
          <div data-testid="admin-chart" data-chart={id}>
            {children}
          </div>
        </>
      )}
    </AdminPanel>
  );
}

/**
 * 30-day trend charts (FE-9.2, UI17): MUI X Charts line/area charts on the backend series —
 * signups, listings created (produce / equipment / blog), reports created vs resolved and
 * contact reveals. Series colours come from the existing palette; axis/grid colours follow
 * light/dark mode. An all-zero series shows a quiet no-activity message instead of a flat chart.
 */
export default function OverviewTrendCharts({ stats }) {
  const { t } = useI18n();
  const { theme } = useTheme();
  const colors = theme === "dark" ? DARK_AXIS : LIGHT_AXIS;

  const series = stats?.series ?? {};
  const days = String(ADMIN_STATS_DAYS);
  const labels = (series.users ?? []).map((point) => formatAxisDate(point?.date));

  const line = (label, color, data, area = false) => ({
    label,
    color,
    data,
    area,
    showMark: false,
    curve: "monotone",
  });

  const signupsTotal = seriesTotal(series.users);
  const listingsTotal =
    seriesTotal(series.produce) + seriesTotal(series.equipment) + seriesTotal(series.blog);
  const reportsCreatedTotal = seriesTotal(series.reports_created);
  const reportsResolvedTotal = seriesTotal(series.reports_resolved);
  const revealsTotal = seriesTotal(series.contact_reveals);
  const noActivity = fillTemplate(t("admin.overview.noActivity"), { days });
  const periodCount = (count) => fillTemplate(t("admin.overview.periodCount"), { count: formatCount(count), days });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <TrendPanel
        id="signups"
        title={t("admin.overview.signupsTitle")}
        meta={periodCount(signupsTotal)}
        emptyText={signupsTotal === 0 ? noActivity : null}
      >
        <TrendChart
          labels={labels}
          colors={colors}
          series={[line(t("admin.overview.signupsTitle"), COLORS.green, counts(series.users), true)]}
        />
      </TrendPanel>

      <TrendPanel
        id="listings"
        title={t("admin.overview.listingsTitle")}
        meta={periodCount(listingsTotal)}
        legend={[
          { label: t("admin.overview.seriesProduce"), color: COLORS.green },
          { label: t("admin.overview.seriesEquipment"), color: COLORS.amber },
          { label: t("admin.overview.seriesBlog"), color: COLORS.sky },
        ]}
        emptyText={listingsTotal === 0 ? noActivity : null}
      >
        <TrendChart
          labels={labels}
          colors={colors}
          series={[
            line(t("admin.overview.seriesProduce"), COLORS.green, counts(series.produce)),
            line(t("admin.overview.seriesEquipment"), COLORS.amber, counts(series.equipment)),
            line(t("admin.overview.seriesBlog"), COLORS.sky, counts(series.blog)),
          ]}
        />
      </TrendPanel>

      <TrendPanel
        id="reports"
        title={t("admin.overview.reportsTitle")}
        meta={fillTemplate(t("admin.overview.reportsMeta"), {
          created: formatCount(reportsCreatedTotal),
          resolved: formatCount(reportsResolvedTotal),
          days,
        })}
        legend={[
          { label: t("admin.overview.seriesCreated"), color: COLORS.amber },
          { label: t("admin.overview.seriesResolved"), color: COLORS.green },
        ]}
        emptyText={reportsCreatedTotal + reportsResolvedTotal === 0 ? noActivity : null}
      >
        <TrendChart
          labels={labels}
          colors={colors}
          series={[
            line(t("admin.overview.seriesCreated"), COLORS.amber, counts(series.reports_created)),
            line(t("admin.overview.seriesResolved"), COLORS.green, counts(series.reports_resolved)),
          ]}
        />
      </TrendPanel>

      <TrendPanel
        id="reveals"
        title={t("admin.overview.revealsTitle")}
        meta={periodCount(revealsTotal)}
        emptyText={revealsTotal === 0 ? noActivity : null}
      >
        <TrendChart
          labels={labels}
          colors={colors}
          series={[line(t("admin.overview.revealsTitle"), COLORS.sky, counts(series.contact_reveals), true)]}
        />
      </TrendPanel>
    </div>
  );
}
