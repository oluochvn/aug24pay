import { useCurrency } from "../lib/useCurrency";

export default function CurrencySelector() {
  const {
    currency,
    setCurrency,
    kesPerUsd,
    kesPerBtc,
    rateUpdatedAt,
    btcRateUpdatedAt,
    rateLoading,
    rateError,
    btcRateLoading,
    btcRateError,
  } = useCurrency();

  const title =
    currency === "KSH"
      ? "KSH"
      : currency === "USD"
        ? rateError
          ? `Exchange rate unavailable: ${rateError}`
          : rateLoading
            ? "Loading exchange rate"
            : `1 USD = ${kesPerUsd?.toLocaleString("en-KE")} KSH${
                rateUpdatedAt ? ` · Updated ${rateUpdatedAt}` : ""
              }`
        : btcRateError
          ? `Bitcoin price unavailable: ${btcRateError}`
          : btcRateLoading
            ? "Loading Bitcoin price"
            : `1 BTC = ${kesPerBtc?.toLocaleString("en-KE")} KSH${
                btcRateUpdatedAt ? ` · Updated ${btcRateUpdatedAt}` : ""
              }`;

  return (
    <select
      aria-label="Currency"
      title={title}
      value={currency}
      onChange={(event) => {
        const selected = event.target.value;
        setCurrency(
          selected === "USD" ? "USD" : selected === "BTC" ? "BTC" : "KSH"
        );
      }}
      className="rounded border border-neutral-200 bg-white px-3 py-1.5 text-sm"
    >
      <option value="KSH">KSH</option>
      <option value="USD" disabled={kesPerUsd === null}>
        USD
      </option>
      <option value="BTC" disabled={kesPerBtc === null}>
        BTC
      </option>
    </select>
  );
}
