import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { NavLink } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  BarChart3,
  CalendarDays,
  Download,
} from "lucide-react";
import { logout, useApi } from "../lib/useApi";
import {
  type Currency,
  formatCurrency,
} from "../lib/currency-utils";
import { useCurrency } from "../lib/useCurrency";
import MobileNavigation from "../components/MobileNavigation";
import { receiptName } from "./receiptMarks";
import receiptBackgroundUrl from "../assets/receipt-background.jpg";

interface MonthData {
  label: string;
  year: number;
  income: number;
  expenses: number;
}

interface CategoryData {
  category: string;
  total: number;
}

interface Report {
  months: MonthData[];
  categories: CategoryData[];
  income: number;
  expenses: number;
}

interface Summary {
  user?: { username?: string };
}

interface Transaction {
  _id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  note?: string;
  date: string;
}

const API_URL = "/api";

function createReceiptNumber(date: Date) {
  const sequence = String(Math.floor(Math.random() * 1000)).padStart(3, "0");
  const monthCode = String.fromCharCode(65 + date.getMonth());
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `VP${sequence}${monthCode}${minute}`;
}

const ranges = [
  { label: "1M", value: 1 },
  { label: "3M", value: 3 },
  { label: "6M", value: 6 },
  { label: "12M", value: 12 },
];
const menu = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, logo: "/dashboard.svg" },
  { label: "Transactions", to: "/transactions", icon: ArrowLeftRight, logo: "/transaction.svg" },
  { label: "Savings", to: "/savings", icon: PiggyBank, logo: "/save1.svg" },
  { label: "Subscriptions", to: "/subscriptions", icon: CalendarDays },
  { label: "Reports", to: "/reports", icon: BarChart3, logo: "/report.svg" },
];

const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? "bg-white font-medium text-[#111827] shadow-sm"
      : "text-gray-500 hover:bg-white/60"
  }`;
const card = "rounded border border-neutral-200 bg-white p-4";
async function fetchTransactions(months: number): Promise<Transaction[]> {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/transactions`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }
  if (!response.ok) throw new Error("Could not load transactions.");
  const result = await response.json().catch(() => null);
  const list: Transaction[] = Array.isArray(result)
    ? result
    : Array.isArray(result?.transactions)
      ? result.transactions
      : [];
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

  return list
    .filter((t) => new Date(t.date) >= from)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
async function downloadPdf(
  report: Report,
  months: number,
  transactions: Transaction[],
  currency: Currency,
  kesPerUsd: number | null,
  kesPerBtc: number | null,
  username: string
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const backgroundImage = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load the receipt background."));
    image.src = receiptBackgroundUrl;
  });
  const drawPageBackground = () => {
    const scale = Math.max(
      W / backgroundImage.naturalWidth,
      H / backgroundImage.naturalHeight
    );
    const imageWidth = backgroundImage.naturalWidth * scale;
    const imageHeight = backgroundImage.naturalHeight * scale;
    doc.saveGraphicsState();
    doc.setGState(doc.GState({ opacity: 0.04 }));
    doc.addImage(
      backgroundImage,
      "JPEG",
      (W - imageWidth) / 2,
      (H - imageHeight) / 2,
      imageWidth,
      imageHeight
    );
    doc.restoreGraphicsState();
  };
  const addReceiptPage = () => {
    doc.addPage();
    drawPageBackground();
  };
  drawPageBackground();
  const M = 46;
  const right = W - M;
  const income = report.income ?? 0;
  const expenses = report.expenses ?? 0;
  const money = (amount: number) =>
    formatCurrency(amount, currency, kesPerUsd, kesPerBtc);
  const signedMoney = (amount: number) =>
    `${amount < 0 ? "-" : ""}${money(Math.abs(amount))}`;
  const generatedAt = new Date();
  const receiptNo = createReceiptNumber(generatedAt);
  const period = months === 1 ? "Last month" : `Last ${months} months`;
  const generatedDate = generatedAt.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const clip = (text: string, width: number) => {
    if (doc.getTextWidth(text) <= width) return text;
    let result = text;
    while (result.length > 1 && doc.getTextWidth(`${result}...`) > width) {
      result = result.slice(0, -1);
    }
    return `${result}...`;
  };
  const drawVectorMark = (
    mark: typeof receiptName,
    x: number,
    y: number,
    width: number,
    height: number
  ) => {
    const tokens = mark.path.match(/[MLZ]|-?\d+(?:\.\d+)?/g);
    if (!tokens) throw new Error("Could not read the receipt name.");
    const path: { op: "m" | "l" | "h"; c?: number[] }[] = [];
    let tokenIndex = 0;
    while (tokenIndex < tokens.length) {
      const command = tokens[tokenIndex++];
      if (command === "Z") {
        path.push({ op: "h" });
        continue;
      }
      const sourceX = Number(tokens[tokenIndex++]);
      const sourceY = Number(tokens[tokenIndex++]);
      if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY)) {
        throw new Error("The receipt name path is invalid.");
      }
      path.push({
        op: command === "M" ? "m" : "l",
        c: [
          x + (sourceX / mark.width) * width,
          y + (sourceY / mark.height) * height,
        ],
      });
    }
    doc.setFillColor(35, 44, 125);
    doc.path(path).fillEvenOdd();
  };
  let y = 42;
  const drawReceiptHeader = (continued = false) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(continued ? 15 : 28);
    doc.setTextColor(17, 17, 17);
    doc.text(continued ? "RECEIPT - CONTINUED" : "RECEIPT", M, y + 24);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(82, 82, 82);
    doc.text(`Receipt No. ${receiptNo}`, right, y + 12, { align: "right" });
    doc.text(`Date: ${generatedDate}`, right, y + 28, { align: "right" });
    y += continued ? 48 : 68;
  };
  const drawPartyBlock = (x: number, title: string, name: string, detail: string) => {
    const blockW = (right - M - 32) / 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 17);
    doc.text(title, x, y);
    doc.setDrawColor(82, 82, 82);
    doc.setLineWidth(0.7);
    doc.line(x, y + 6, x + blockW, y + 6);
    doc.setFontSize(10);
    doc.text(clip(name, blockW), x, y + 23);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(82, 82, 82);
    doc.text(clip(detail, blockW), x, y + 39);
  };
  drawReceiptHeader();
  const blockW = (right - M - 32) / 2;
  drawPartyBlock(M, "BILLED TO", username || "Personal account", `Report period: ${period}`);
  drawPartyBlock(M + blockW + 32, "SENT BY", "Paytrack", "Personal finance report");
  y += 70;

  const monthlyColumns = {
    month: M,
    income: M + 245,
    expenses: M + 365,
    net: right,
  };
  const drawMonthlyHeader = (continued = false) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 17);
    doc.text(continued ? "MONTHLY TOTALS - CONTINUED" : "MONTHLY TOTALS", M, y);
    y += 15;
    doc.setFontSize(8);
    doc.text("MONTH", monthlyColumns.month, y);
    doc.text("INCOME", monthlyColumns.income, y, { align: "right" });
    doc.text("EXPENSES", monthlyColumns.expenses, y, { align: "right" });
    doc.text("NET", monthlyColumns.net, y, { align: "right" });
    y += 7;
    doc.setDrawColor(156, 156, 156);
    doc.line(M, y, right, y);
    y += 13;
  };
  drawMonthlyHeader();
  report.months.forEach((month) => {
    if (y + 18 + 135 > H - M) {
      addReceiptPage();
      y = 42;
      drawReceiptHeader(true);
      drawMonthlyHeader(true);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(55, 55, 55);
    doc.text(`${month.label} ${month.year}`, monthlyColumns.month, y);
    doc.text(money(month.income), monthlyColumns.income, y, { align: "right" });
    doc.text(money(month.expenses), monthlyColumns.expenses, y, { align: "right" });
    doc.text(signedMoney(month.income - month.expenses), monthlyColumns.net, y, {
      align: "right",
    });
    y += 7;
    doc.setDrawColor(229, 229, 229);
    doc.line(M, y, right, y);
    y += 12;
  });
  y += 16;

  const columns = {
    description: M,
    date: M + 285,
    type: right - 105,
    amount: right,
  };
  const drawTableHeader = () => {
    doc.setDrawColor(55, 55, 55);
    doc.setLineWidth(0.8);
    doc.line(M, y, right, y);
    y += 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 17);
    doc.text("ITEM DESCRIPTION", columns.description, y);
    doc.text("DATE", columns.date, y);
    doc.text("TYPE", columns.type, y);
    doc.text("TOTAL", columns.amount, y, { align: "right" });
    y += 8;
    doc.setDrawColor(156, 156, 156);
    doc.setLineWidth(0.5);
    doc.line(M, y, right, y);
    y += 16;
  };
  drawTableHeader();
  const rowHeight = 28;
  if (transactions.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(82, 82, 82);
    doc.text("No transactions recorded for this period.", M, y);
    y += rowHeight;
  }
  transactions.forEach((transaction) => {
    if (y + rowHeight + 135 > H - M) {
      addReceiptPage();
      y = 42;
      drawReceiptHeader(true);
      drawTableHeader();
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 17);
    const description = transaction.note
      ? `${transaction.category || "Transaction"} - ${transaction.note}`
      : transaction.category || "Transaction";
    doc.text(clip(description, 265), columns.description, y);
    doc.text(
      new Date(transaction.date).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      columns.date,
      y
    );
    doc.text(transaction.type === "income" ? "Income" : "Expense", columns.type, y);
    doc.setFont("helvetica", "bold");
    doc.text(
      `${transaction.type === "income" ? "+" : "-"}${money(Math.abs(transaction.amount))}`,
      columns.amount,
      y,
      { align: "right" }
    );
    y += 9;
    doc.setDrawColor(229, 229, 229);
    doc.setLineWidth(0.4);
    doc.line(M, y, right, y);
    y += rowHeight - 9;
  });

  if (y + 130 > H - M) {
    addReceiptPage();
    y = 42;
    drawReceiptHeader(true);
  }
  y += 4;
  doc.setDrawColor(55, 55, 55);
  doc.setLineWidth(0.8);
  doc.line(M, y, right, y);
  y += 22;
  const summaryTop = y;
  const summaryX = M + (right - M) * 0.57;
  const leftWidth = summaryX - M - 20;
  const categoryTotal = report.categories.reduce(
    (total, category) => total + category.total,
    0
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(17, 17, 17);
  doc.text("SPENDING BY CATEGORY", M, summaryTop);
  doc.text("SUMMARY", summaryX, summaryTop);
  let categoryY = summaryTop + 19;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(82, 82, 82);
  if (report.categories.length === 0) {
    doc.text("No expenses in this period.", M, categoryY);
    categoryY += 16;
  } else {
    report.categories.forEach((category) => {
      if (categoryY + 18 > H - M - 20) {
        addReceiptPage();
        y = 42;
        drawReceiptHeader(true);
        categoryY = y + 8;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(17, 17, 17);
        doc.text("SPENDING BY CATEGORY - CONTINUED", M, categoryY);
        categoryY += 18;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(82, 82, 82);
      }
      doc.text(clip(category.category, leftWidth - 68), M, categoryY);
      const percent = categoryTotal
        ? Math.round((category.total / categoryTotal) * 100)
        : 0;
      doc.text(`${money(category.total)} - ${percent}%`, M + leftWidth, categoryY, {
        align: "right",
      });
      categoryY += 17;
    });
  }
  const summaryRows = [
    { label: "Income", value: money(income) },
    { label: "Expenses", value: money(expenses) },
    { label: "Net total", value: signedMoney(income - expenses), bold: true },
  ];
  let summaryY = summaryTop + 19;
  const summaryValueX = right;
  const summaryLabelX = summaryX;
  summaryRows.forEach((row) => {
    doc.setFont("helvetica", row.bold ? "bold" : "normal");
    doc.setFontSize(9);
    const textColor = row.bold ? 17 : 82;
    doc.setTextColor(textColor, textColor, textColor);
    doc.text(row.label, summaryLabelX, summaryY);
    doc.text(row.value, summaryValueX, summaryY, { align: "right" });
    summaryY += 18;
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(107, 107, 107);
  doc.text(
    `${transactions.length} transaction${transactions.length === 1 ? "" : "s"}`,
    summaryLabelX,
    summaryY
  );

  y = Math.max(categoryY, summaryY) + 24;
  if (y + 67 > H - M) {
    addReceiptPage();
    y = 42;
    drawReceiptHeader(true);
  }
  const preparedByTop = y + 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(55, 55, 55);
  doc.text("PREPARED BY", W / 2, preparedByTop, { align: "center" });
  drawVectorMark(receiptName, (W - 78) / 2, preparedByTop + 5, 78, 25);
  y = preparedByTop + 49;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 107, 107);
  doc.text("Thank you for using Paytrack.", W / 2, y, { align: "center" });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(156, 156, 156);
    doc.text(`Page ${i} of ${pages}`, right, H - 20, { align: "right" });
    doc.text("paytrack", M, H - 20);
  }

  const date = generatedAt.toISOString().slice(0, 10);
  doc.save(`paytrack-receipt-${months}m-${date}.pdf`);
}
const CHART_W = 600;
const CHART_H = 200;
const X_START = 3;
const X_SPAN = 94;

const compact = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(n));
};

const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = [1, 2, 4, 6, 8, 10].find((s) => n <= s) ?? 10;
  return step * pow;
};

const smoothPath = (pts: { x: number; y: number }[]) => {
  if (pts.length === 0) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const mx = (a.x + b.x) / 2;
    d += ` C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
};

function TrendChart({ months }: { months: MonthData[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const { currency, kesPerUsd, kesPerBtc, formatMoney } = useCurrency();
  const n = months.length;
  if (n === 0) return null;

  const max = niceMax(Math.max(...months.flatMap((m) => [m.income, m.expenses])));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const formatTick = (amount: number) =>
    currency === "USD"
      ? kesPerUsd === null
        ? "--"
        : `$${compact(amount / kesPerUsd)}`
      : currency === "BTC"
        ? kesPerBtc === null
          ? "--"
          : `₿${compact(amount / kesPerBtc)}`
        : compact(amount);

  const xPct = (i: number) => (n === 1 ? 50 : X_START + (i / (n - 1)) * X_SPAN);
  const yPct = (v: number) => 100 - (v / max) * 100;

  const toPoints = (key: "income" | "expenses") =>
    months.map((m, i) => ({
      x: (xPct(i) / 100) * CHART_W,
      y: (yPct(m[key]) / 100) * CHART_H,
    }));

  const inc = toPoints("income");
  const exp = toPoints("expenses");
  const incPath = smoothPath(inc);
  const areaPath =
    n > 1 ? `${incPath} L ${inc[n - 1].x} ${CHART_H} L ${inc[0].x} ${CHART_H} Z` : "";

  const active = hover ?? n - 1;
  const am = months[active];
  const activeLeft = `${xPct(active)}%`;

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (n === 1) {
      setHover(0);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const idx = Math.round(((pct - X_START) / X_SPAN) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, idx)));
  };
  return (
    <div className="mt-4 pt-16">
      <div className="flex">
        <div className="relative h-48 w-11 shrink-0">
          {ticks.map((t, i) => (
            <span
              key={i}
              className="absolute right-2 translate-y-1/2 text-xs tabular-nums text-gray-500"
              style={{ bottom: `${(i / 4) * 100}%` }}
            >
              {formatTick(t)}
            </span>
          ))}
        </div>
        <div
          className="relative h-48 min-w-0 flex-1 touch-pan-y"
          onPointerMove={handleMove}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((_, i) => (
            <div
              key={i}
              className="absolute inset-x-0 border-t border-neutral-100"
              style={{ bottom: `${(i / 4) * 100}%` }}
            />
          ))}

          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#111827" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#111827" stopOpacity="0" />
              </linearGradient>
            </defs>

            {n > 1 && <path d={areaPath} fill="url(#trend-fill)" />}

            {n > 1 && (
              <path
                d={smoothPath(exp)}
                fill="none"
                stroke="#97979a"
                strokeWidth={2}
                strokeDasharray="5 5"
                strokeLinecap="butt"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {n > 1 && (
              <path
                d={incPath}
                fill="none"
                stroke="#111827"
                strokeWidth={2.5}
                strokeLinecap="butt"
                strokeLinejoin="miter"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          <div
            className="pointer-events-none absolute inset-y-0 border-l border-dashed border-neutral-500"
            style={{ left: activeLeft }}
          />
          <span
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded border-2 border-white bg-gray-400"
            style={{ left: activeLeft, top: `${yPct(am.expenses)}%` }}
          />
          <span
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded border-2 border-white bg-[#111827] shadow"
            style={{ left: activeLeft, top: `${yPct(am.income)}%` }}
          />
          <div
            className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-full rounded border border-neutral-200 bg-white px-3 py-2 shadow-lg"
            style={{
              left: `clamp(70px, ${xPct(active)}%, calc(100% - 70px))`,
              top: `calc(${yPct(Math.max(am.income, am.expenses))}% - 16px)`,
            }}
          >
            <p className="text-xs font-semibold">
              {am.label} {am.year}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-600">
              <span className="h-2 w-2 rounded bg-[#111827]" />
              Income: {formatMoney(am.income)}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-600">
              <span className="h-2 w-2 rounded bg-gray-400" />
              Expenses: {formatMoney(am.expenses)}
            </p>
          </div>
        </div>
      </div>
      <div className="flex">
        <div className="w-11 shrink-0" />
        <div className="relative mt-2 h-4 min-w-0 flex-1">
          {months.map((m, i) => (
            <span
              key={`${m.year}-${m.label}`}
              className={`absolute -translate-x-1/2 text-xs text-gray-500 ${
                i % 2 === 1 && n > 6 ? "hidden sm:block" : ""
              }`}
              style={{ left: `${xPct(i)}%` }}
            >
              {m.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
function Reports() {
  const { currency, kesPerUsd, kesPerBtc, formatMoney } = useCurrency();
  const [months, setMonths] = useState(3);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const { data: report, loading, error } = useApi<Report>(
    `/reports?months=${months}`
  );
  const { data: summary } = useApi<Summary>("/summary");

  const username = summary?.user?.username || "";

  const income = report?.income || 0;
  const expenses = report?.expenses || 0;

  const categoryTotal = report?.categories.reduce((s, c) => s + c.total, 0) || 0;

  const stats = [
    { label: "Income", value: formatMoney(income), color: "text-black" },
    { label: "Expenses", value: formatMoney(expenses), color: "text-black" },
  ];
  const handleDownload = async () => {
    if (!report || exporting) return;
    setExportError("");
    setExporting(true);
    try {
      const transactions = await fetchTransactions(months);
      await downloadPdf(
        report,
        months,
        transactions,
        currency,
        kesPerUsd,
        kesPerBtc,
        username
      );
    } catch (err) {
      setExportError(
        err instanceof Error && err.message
          ? err.message
          : "Could not create the PDF. Please try again."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="dashboard min-h-screen bg-white text-[#111827] lg:flex">
      
      <aside className="hidden w-56 shrink-0 flex-col border-r border-neutral-200 p-4 pt-10 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <NavLink to="/dashboard" className="flex items-center gap-2 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-black">
            <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
          </div>
          <span className="text-sm font-semibold">paytrack</span>
        </NavLink>

        <nav className="mt-8 space-y-1 border-b-2 border-white/10 w-45">
          {menu.map(({ label, to, icon: Icon, logo }) => (
            <NavLink key={to} to={to} className={sideLink}>
              {logo ? (
                <img src={logo} alt="" className="h-[18px] w-[18px] object-contain" />
              ) : (
                <Icon size={18} />
              )}
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-1">
          <button
            type="button"
            onClick={logout}
            className={sideLink({ isActive: false })}
          >
            <LogOut size={18} />
            Log out
          </button>

          <div className="mt-3 flex items-center gap-3 rounded border border-neutral-200 bg-white p-3">
            <div
              title={username}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1c1c1d] text-xs font-medium text-white"
            >
              {username ? username.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {username || "Your account"}
              </p>
              <p className="text-xs text-gray-500">Personal account</p>
            </div>
          </div>
        </div>
      </aside>

      
      <div className="min-w-0 flex-1 p-2 pb-6 sm:p-4">
        
        <div className="mx-3 mt-3 flex items-center gap-2 sm:mx-4 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-[#1c1c1d]">
            <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
          </div>
          <span className="text-sm font-semibold">paytrack</span>
        </div>

        <MobileNavigation items={menu} />
        <div className="mx-3 mt-6 flex flex-wrap items-end justify-between gap-3 sm:mx-4 md:mx-8">
          <div>
            <h1 className="text-2xl font-semibold">Reports</h1>
            <p className="text-sm text-gray-500">See where your money goes</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ranges.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setMonths(r.value)}
                className={`rounded px-4 py-1.5 text-sm transition-colors ${
                  months === r.value
                    ? "bg-[#111827] text-white"
                    : "bg-white text-gray-600 hover:bg-white/60"
                }`}
              >
                {r.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleDownload}
              disabled={
                !report ||
                loading ||
                exporting ||
                (currency === "USD" && kesPerUsd === null) ||
                (currency === "BTC" && kesPerBtc === null)
              }
              className="flex items-center gap-2 rounded border border-neutral-200 bg-white px-4 py-1.5 text-sm text-[#111827] transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} />
              {exporting ? "Preparing..." : "Download PDF"}
            </button>
          </div>
        </div>
        {exportError && (
          <p className="mx-3 mt-3 text-xs text-gray-400 sm:mx-4 md:mx-8">
            {exportError}
          </p>
        )}
        {error && !report && (
          <div className={`mx-3 mt-6 text-sm text-gray-500 sm:mx-4 md:mx-8 md:mt-8 ${card}`}>
            {error}
          </div>
        )}

        {(!error || report) && (
          <>
            <div className="m-3 mt-5 grid grid-cols-2 gap-3 sm:m-4 sm:mt-6 md:m-8 md:mt-6 md:grid-cols-2 md:gap-6">
              {stats.map((s) => (
                <div key={s.label} className={card}>
                  <p className="text-sm text-gray-500">{s.label}</p>
                  <p
                    className={`mt-1 break-words text-lg font-semibold sm:text-2xl ${s.color}`}
                  >
                    {loading ? "..." : s.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mx-3 space-y-4 sm:mx-4 md:mx-8 md:space-y-6">
              <div className={card}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">Income vs expenses</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <span className="h-0.5 w-4 rounded bg-black" />
                      Income
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-4 border-t-2 border-dashed border-gray-400" />
                      Expenses
                    </span>
                  </div>
                </div>
                {!loading && income === 0 && expenses === 0 ? (
                  <p className="mt-3 text-sm text-gray-500">
                    No transactions in this period yet.
                  </p>
                ) : (
                  <TrendChart months={report?.months ?? []} />
                )}
              </div>
              <div className={card}>
                <p className="text-sm font-semibold">Spending by category</p>

                {!loading && report?.categories.length === 0 && (
                  <p className="mt-3 text-sm text-gray-500">
                    No expenses in this period yet.
                  </p>
                )}
                <ul className="mt-3 space-y-4">
                  {report?.categories.map((c) => {
                    const pct = categoryTotal
                      ? Math.round((c.total / categoryTotal) * 100)
                      : 0;
                    return (
                      <li key={c.category}>
                        <div className="mb-1 flex flex-col gap-0.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                          <span className="truncate font-medium">{c.category}</span>
                          <span className="shrink-0 text-xs text-gray-500 sm:text-sm">
                            {formatMoney(c.total)} · {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded bg-neutral-200">
                          <div
                            className="h-2 rounded bg-[#111827]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Reports;