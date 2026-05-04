import { useState, useMemo } from "react";
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

const fmtShort = (n) => {
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(2)}млрд`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(2)}млн`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1)}тис`;
  return n.toFixed(0);
};

export default function App() {
  const [initial, setInitial] = useState(100000);
  const [monthly, setMonthly] = useState(5000);
  const [rate, setRate] = useState(15);
  const [years, setYears] = useState(10);
  const [inflation, setInflation] = useState(8);
  const [fee, setFee] = useState(0.5);
  const [taxRate, setTaxRate] = useState(18);
  const [compoundFreq, setCompoundFreq] = useState(12);
  const [currency, setCurrency] = useState("₴");
  const [activeTab, setActiveTab] = useState("chart");

  const calc = useMemo(() => {
    const months = years * 12;
    const monthlyRate = (rate / 100) / compoundFreq;
    const monthlyFee = (fee / 100) / 12;
    const monthlyInflation = (inflation / 100) / 12;

    let balance = initial;
    let totalContributions = initial;
    let totalFeesPaid = 0;
    let totalInterestEarned = 0;

    const chartData = [];
    const tableData = [];

    for (let m = 1; m <= months; m++) {
      const interest = balance * monthlyRate;
      const feeAmt = balance * monthlyFee;
      balance = balance + interest - feeAmt + monthly;
      totalContributions += monthly;
      totalFeesPaid += feeAmt;
      totalInterestEarned += interest;

      if (m % 12 === 0 || m === months) {
        const year = Math.ceil(m / 12);
        const grossProfit = balance - totalContributions;
        const taxAmt = Math.max(0, grossProfit) * (taxRate / 100);
        const afterTax = balance - taxAmt;
        const inflationFactor = Math.pow(1 + monthlyInflation, m);
        const realValue = afterTax / inflationFactor;

        chartData.push({
          year: `${year}р`,
          nominal: Math.round(balance),
          afterTax: Math.round(afterTax),
          real: Math.round(realValue),
          contributions: Math.round(totalContributions),
        });

        tableData.push({
          year,
          balance: Math.round(balance),
          afterTax: Math.round(afterTax),
          real: Math.round(realValue),
          contributions: Math.round(totalContributions),
          interest: Math.round(totalInterestEarned),
          fees: Math.round(totalFeesPaid),
          taxAmt: Math.round(taxAmt),
        });
      }
    }

    const finalRow = tableData[tableData.length - 1] || {};
    const grossProfit = (finalRow.balance || 0) - totalContributions;
    const taxFinal = Math.max(0, grossProfit) * (taxRate / 100);
    const multiplier = totalContributions > 0 ? (finalRow.afterTax || 0) / totalContributions : 0;

    return {
      chartData, tableData, totalContributions, grossProfit,
      netProfit: grossProfit - taxFinal,
      totalFees: totalFeesPaid, taxFinal,
      finalBalance: finalRow.balance || 0,
      afterTax: finalRow.afterTax || 0,
      realValue: finalRow.real || 0,
      multiplier,
      purchasingLoss: (finalRow.afterTax || 0) - (finalRow.real || 0),
    };
  }, [initial, monthly, rate, years, inflation, fee, taxRate, compoundFreq]);

  const SliderInput = ({ label, value, onChange, min, max, step = 1, suffix = "", prefix = "" }) => (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <label style={{ color: "#8fa3b1", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "monospace" }}>{label}</label>
        <span style={{ color: "#e2c97e", fontFamily: "monospace", fontSize: 14, fontWeight: 700 }}>
          {prefix}{value.toLocaleString("uk-UA")}{suffix}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          width: "100%", appearance: "none", height: 3, borderRadius: 2, outline: "none", cursor: "pointer",
          background: `linear-gradient(to right, #e2c97e 0%, #e2c97e ${((value - min) / (max - min)) * 100}%, #2a3a4a ${((value - min) / (max - min)) * 100}%, #2a3a4a 100%)`,
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
        <span style={{ color: "#4a6070", fontSize: 10, fontFamily: "monospace" }}>{prefix}{min}{suffix}</span>
        <span style={{ color: "#4a6070", fontSize: 10, fontFamily: "monospace" }}>{prefix}{max}{suffix}</span>
      </div>
    </div>
  );

  const StatCard = ({ label, value, sub, highlight = false, negative = false }) => (
    <div style={{
      background: highlight ? "linear-gradient(135deg,#1a2f3a,#1e3545)" : "#111d25",
      border: `1px solid ${highlight ? "#e2c97e44" : "#1e2d38"}`,
      borderRadius: 12, padding: "16px 20px", flex: "1 1 140px", minWidth: 120,
    }}>
      <div style={{ color: "#5a7a8a", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 8 }}>{label}</div>
      <div style={{ color: negative ? "#e27e7e" : highlight ? "#e2c97e" : "#c8dde8", fontFamily: "monospace", fontSize: 18, fontWeight: 700, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ color: "#3a5565", fontSize: 10, marginTop: 6, fontFamily: "monospace" }}>{sub}</div>}
    </div>
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "#0d1920", border: "1px solid #2a3d4d", borderRadius: 8, padding: "12px 16px", fontFamily: "monospace", fontSize: 12 }}>
        <div style={{ color: "#e2c97e", marginBottom: 8, fontWeight: 700 }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color, marginBottom: 3 }}>{p.name}: {currency}{fmtShort(p.value)}</div>
        ))}
      </div>
    );
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080f14; }
        input[type=range] { -webkit-appearance: none; appearance: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #e2c97e; cursor: pointer; box-shadow: 0 0 8px #e2c97e66; }
        input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #e2c97e; cursor: pointer; border: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d1920; }
        ::-webkit-scrollbar-thumb { background: #2a3d4d; border-radius: 2px; }
        select { background: #111d25; color: #c8dde8; border: 1px solid #2a3d4d; border-radius: 6px; padding: 6px 10px; font-family: monospace; font-size: 13px; outline: none; }
        th { position: sticky; top: 0; background: #0d1920; z-index: 1; }
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap');
      `}</style>

      <div style={{ minHeight: "100vh", background: "#080f14", color: "#c8dde8", fontFamily: "sans-serif", padding: "24px 16px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ color: "#e2c97e", fontFamily: "monospace", fontSize: 11, letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: 8 }}>Інвестиційний аналіз</div>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 28, fontWeight: 700, color: "#e8f4ff", letterSpacing: "-0.02em" }}>
            Калькулятор складного відсотку
          </h1>
          <p style={{ color: "#4a6a7a", fontSize: 13, marginTop: 8, fontFamily: "monospace" }}>з урахуванням інфляції · податків · комісій</p>
        </div>

        <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "clamp(260px,30%,320px) 1fr", gap: 20, alignItems: "start" }}>

          {/* LEFT PANEL */}
          <div style={{ background: "#0d1920", borderRadius: 16, padding: 24, border: "1px solid #1a2d3a" }}>

            <div style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div>
                <div style={{ color: "#5a7a8a", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 4 }}>Валюта</div>
                <select value={currency} onChange={e => setCurrency(e.target.value)}>
                  <option value="₴">₴ UAH</option>
                  <option value="$">$ USD</option>
                  <option value="€">€ EUR</option>
                </select>
              </div>
              <div>
                <div style={{ color: "#5a7a8a", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "monospace", marginBottom: 4 }}>Нарахування</div>
                <select value={compoundFreq} onChange={e => setCompoundFreq(Number(e.target.value))}>
                  <option value={365}>Щоденно</option>
                  <option value={12}>Щомісячно</option>
                  <option value={4}>Щоквартально</option>
                  <option value={2}>Двічі на рік</option>
                  <option value={1}>Щорічно</option>
                </select>
              </div>
            </div>

            <SectionTitle>💰 Капітал</SectionTitle>
            <SliderInput label="Початковий внесок" value={initial} onChange={setInitial} min={0} max={5000000} step={10000} prefix={currency} />
            <SliderInput label="Щомісячне поповнення" value={monthly} onChange={setMonthly} min={0} max={100000} step={500} prefix={currency} />

            <SectionTitle>📈 Прибутковість</SectionTitle>
            <SliderInput label="Річна ставка" value={rate} onChange={setRate} min={0.5} max={50} step={0.5} suffix="%" />
            <SliderInput label="Термін" value={years} onChange={setYears} min={1} max={40} suffix=" р" />

            <SectionTitle>⚖️ Витрати та корекції</SectionTitle>
            <SliderInput label="Річна інфляція" value={inflation} onChange={setInflation} min={0} max={30} step={0.5} suffix="%" />
            <SliderInput label="Комісія обслуговування" value={fee} onChange={setFee} min={0} max={5} step={0.1} suffix="%" />
            <SliderInput label="Податок на прибуток" value={taxRate} onChange={setTaxRate} min={0} max={40} suffix="%" />
          </div>

          {/* RIGHT PANEL */}
          <div>
            {/* Stat Cards Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
              <StatCard label="Номінальна сума" value={`${currency}${fmtShort(calc.finalBalance)}`} sub={`Брутто за ${years} р`} highlight />
              <StatCard label="Після податків" value={`${currency}${fmtShort(calc.afterTax)}`} sub={`Нетто після ${taxRate}% ПДФО`} />
              <StatCard label="Реальна вартість" value={`${currency}${fmtShort(calc.realValue)}`} sub={`З урахуванням інфляції ${inflation}%`} />
              <StatCard label="Множник" value={`×${calc.multiplier.toFixed(2)}`} sub="Внески → Капітал (нетто)" />
            </div>
            {/* Stat Cards Row 2 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              <StatCard label="Внесено всього" value={`${currency}${fmtShort(calc.totalContributions)}`} />
              <StatCard label="Прибуток (брутто)" value={`${currency}${fmtShort(calc.grossProfit)}`} />
              <StatCard label="Сплачено комісій" value={`${currency}${fmtShort(calc.totalFees)}`} negative />
              <StatCard label="Сплачено податків" value={`${currency}${fmtShort(calc.taxFinal)}`} negative />
              <StatCard label="Знецінення інфляцією" value={`-${currency}${fmtShort(calc.purchasingLoss)}`} sub="Втрата купівельної спроможності" negative />
            </div>

            {/* Chart / Table */}
            <div style={{ background: "#0d1920", borderRadius: 16, border: "1px solid #1a2d3a", overflow: "hidden" }}>
              <div style={{ display: "flex", gap: 4, padding: "12px 16px", borderBottom: "1px solid #1a2d3a" }}>
                {[["chart","📊 Лінійний"],["area","📉 Зони"],["table","📋 Таблиця"]].map(([id, label]) => (
                  <button key={id} onClick={() => setActiveTab(id)} style={{
                    background: activeTab === id ? "#1e3545" : "none",
                    color: activeTab === id ? "#e2c97e" : "#4a6a7a",
                    border: "none", cursor: "pointer", padding: "8px 18px",
                    borderRadius: 8, fontFamily: "monospace", fontSize: 12,
                    letterSpacing: "0.08em", transition: "all 0.2s",
                  }}>{label}</button>
                ))}
              </div>

              <div style={{ padding: 20 }}>
                {activeTab !== "table" ? (
                  <div style={{ height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      {activeTab === "chart" ? (
                        <LineChart data={calc.chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1a2d3a" />
                          <XAxis dataKey="year" stroke="#3a5565" tick={{ fill: "#5a7a8a", fontSize: 11, fontFamily: "monospace" }} />
                          <YAxis stroke="#3a5565" tick={{ fill: "#5a7a8a", fontSize: 11, fontFamily: "monospace" }} tickFormatter={fmtShort} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend wrapperStyle={{ fontFamily: "monospace", fontSize: 11, color: "#5a7a8a" }} />
                          <Line type="monotone" dataKey="nominal" name="Номінальна" stroke="#e2c97e" strokeWidth={2.5} dot={false} />
                          <Line type="monotone" dataKey="afterTax" name="Після податків" stroke="#7eb8e2" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="real" name="Реальна (−інфляція)" stroke="#7ee29a" strokeWidth={2} dot={false} strokeDasharray="6 3" />
                          <Line type="monotone" dataKey="contributions" name="Внески" stroke="#5a7a8a" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                        </LineChart>
                      ) : (
                        <AreaChart data={calc.chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                          <defs>
                            <linearGradient id="gNom" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#e2c97e" stopOpacity={0.25} />
                              <stop offset="95%" stopColor="#e2c97e" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="gReal" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#7ee29a" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#7ee29a" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="gCont" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#5a7a8a" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#5a7a8a" stopOpacity={0.03} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1a2d3a" />
                          <XAxis dataKey="year" stroke="#3a5565" tick={{ fill: "#5a7a8a", fontSize: 11, fontFamily: "monospace" }} />
                          <YAxis stroke="#3a5565" tick={{ fill: "#5a7a8a", fontSize: 11, fontFamily: "monospace" }} tickFormatter={fmtShort} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend wrapperStyle={{ fontFamily: "monospace", fontSize: 11, color: "#5a7a8a" }} />
                          <Area type="monotone" dataKey="contributions" name="Внески" stroke="#5a7a8a" fill="url(#gCont)" strokeWidth={1.5} />
                          <Area type="monotone" dataKey="real" name="Реальна" stroke="#7ee29a" fill="url(#gReal)" strokeWidth={2} />
                          <Area type="monotone" dataKey="nominal" name="Номінальна" stroke="#e2c97e" fill="url(#gNom)" strokeWidth={2.5} />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div style={{ maxHeight: 380, overflowY: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "monospace", fontSize: 12 }}>
                      <thead>
                        <tr>
                          {["Рік","Номінал","Після пд.","Реальна","Внески","% дохід","Комісії","Податок"].map(h => (
                            <th key={h} style={{ color: "#5a7a8a", textAlign: "right", padding: "8px 10px", borderBottom: "1px solid #1a2d3a", fontSize: 10, letterSpacing: "0.05em" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {calc.tableData.map((r, i) => (
                          <tr key={i} style={{ background: i % 2 === 0 ? "transparent" : "#0a161e" }}>
                            <td style={{ color: "#e2c97e", textAlign: "right", padding: "7px 10px" }}>{r.year}</td>
                            <td style={{ color: "#c8dde8", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.balance)}</td>
                            <td style={{ color: "#7eb8e2", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.afterTax)}</td>
                            <td style={{ color: "#7ee29a", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.real)}</td>
                            <td style={{ color: "#5a7a8a", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.contributions)}</td>
                            <td style={{ color: "#9ae2b4", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.interest)}</td>
                            <td style={{ color: "#e27e7e", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.fees)}</td>
                            <td style={{ color: "#e2a07e", textAlign: "right", padding: "7px 10px" }}>{currency}{fmtShort(r.taxAmt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Insight bar */}
            <div style={{ marginTop: 16, background: "#0d1920", border: "1px solid #1a2d3a", borderRadius: 12, padding: "14px 20px", fontFamily: "monospace", fontSize: 12, color: "#5a8a9a", lineHeight: 1.7 }}>
              <span style={{ color: "#e2c97e" }}>💡 Аналіз: </span>
              При ставці <span style={{ color: "#e2c97e" }}>{rate}%</span> та інфляції <span style={{ color: "#e27e7e" }}>{inflation}%</span>{" "}
              реальна прибутковість: <span style={{ color: rate - inflation > 0 ? "#7ee29a" : "#e27e7e" }}>{(rate - inflation).toFixed(1)}%</span> річних.{" "}
              Комісії {fee}% з'їдають <span style={{ color: "#e27e7e" }}>{currency}{fmtShort(calc.totalFees)}</span> за {years} р.{" "}
              Інфляція знецінює на <span style={{ color: "#e27e7e" }}>{currency}{fmtShort(calc.purchasingLoss)}</span>.{" "}
              Чистий реальний прибуток: <span style={{ color: "#7ee29a" }}>{currency}{fmtShort(calc.realValue - calc.totalContributions)}</span>.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{
      color: "#e2c97e", fontSize: 10, letterSpacing: "0.15em",
      textTransform: "uppercase", fontFamily: "monospace",
      margin: "20px 0 16px", paddingBottom: 8,
      borderBottom: "1px solid #1a2d3a",
    }}>{children}</div>
  );
}