import React, { useEffect, useRef } from "react";

const LEN = 6;

// Brand look (deep green + gold). Plain CSS so focus / filled / error states don't need JS; the
// !important flags beat the theme's global input rules, which the old inline styles relied on beating.
const CSS = `
.cyt-otp { display: flex; align-items: center; gap: 8px; }
.cyt-otp-sep { flex: 0 0 auto; width: 10px; height: 2px; border-radius: 2px; background: #cfdcd4; }
.cyt-otp input.cyt-otp-box {
  flex: 1; width: 100%; min-width: 0; height: 58px !important; margin: 0 !important; padding: 0 !important;
  box-sizing: border-box; text-align: center; font-size: 24px !important; font-weight: 800; line-height: 1;
  font-variant-numeric: tabular-nums; color: #0b1712 !important; caret-color: #e3a83a;
  background: #f8faf9 !important; border: 1.5px solid #dbe5df !important; border-radius: 12px !important;
  box-shadow: none !important; outline: none !important;
  transition: border-color .15s ease, box-shadow .15s ease, background .15s ease, transform .12s ease;
}
.cyt-otp input.cyt-otp-box:hover:not(:disabled) { border-color: #b9cdc1 !important; }
.cyt-otp input.cyt-otp-box.filled {
  background: #f0fdf4 !important; border-color: #8cc4a3 !important; color: #14532d !important;
  animation: cytOtpPop .16s ease;
}
.cyt-otp input.cyt-otp-box:focus {
  background: #fff !important; border-color: #1e7a4c !important; box-shadow: 0 0 0 3px #dcefe3 !important;
}
/* all six in: a quiet gold edge says "ready" */
.cyt-otp.full input.cyt-otp-box { border-color: #1e7a4c !important; box-shadow: inset 0 -3px 0 #e3a83a !important; }
.cyt-otp.full input.cyt-otp-box:focus { box-shadow: inset 0 -3px 0 #e3a83a, 0 0 0 3px #dcefe3 !important; }
/* wrong code */
.cyt-otp.err input.cyt-otp-box { border-color: #f0a3a3 !important; background: #fff7f7 !important; color: #b91c1c !important; box-shadow: none !important; }
.cyt-otp.err { animation: cytOtpShake .34s ease; }
.cyt-otp input.cyt-otp-box:disabled { opacity: .6; cursor: progress; }
@keyframes cytOtpPop { 0% { transform: scale(.92); } 60% { transform: scale(1.04); } 100% { transform: scale(1); } }
@keyframes cytOtpShake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-5px); } 40%,80% { transform: translateX(5px); } }
@media (max-width: 380px) {
  .cyt-otp { gap: 6px; }
  .cyt-otp-sep { width: 6px; }
  .cyt-otp input.cyt-otp-box { height: 52px !important; font-size: 21px !important; border-radius: 10px !important; }
}
@media (prefers-reduced-motion: reduce) {
  .cyt-otp, .cyt-otp input.cyt-otp-box { animation: none !important; transition: none !important; }
}
`;

/**
 * 6-box segmented OTP input.
 *  - auto-focus first box (autoFocus)
 *  - type to advance, Backspace to go back, Arrow keys to move
 *  - paste a full code into any box and it distributes across all boxes
 *  - autofill (iOS "From Mail", Android one-time-code) can drop the whole code into one
 *    box — so boxes don't cap input at one character; extra digits flow into the next boxes
 *  - digits only, mobile numeric keypad
 *
 * Props: value (string), onChange(str), onComplete(str), disabled, autoFocus,
 *        error (bool: red boxes + a small shake, e.g. after a wrong code)
 */
export default function OtpInput({
  value = "",
  onChange,
  onComplete,
  disabled = false,
  autoFocus = false,
  error = false,
}) {
  const inputsRef = useRef([]);
  const lastCompleted = useRef("");

  const digits = value.replace(/\D/g, "").slice(0, LEN).split("");
  while (digits.length < LEN) digits.push("");

  useEffect(() => {
    if (!autoFocus) return;
    const t = setTimeout(() => inputsRef.current[0]?.focus(), 50);
    return () => clearTimeout(t);
  }, [autoFocus]);

  // Boxes are disabled while a code is being checked, and a disabled box loses focus. When the check
  // comes back (e.g. a wrong code), put the cursor back in the last box so Backspace / typing works
  // straight away instead of needing a tap first.
  const wasDisabled = useRef(disabled);
  useEffect(() => {
    if (wasDisabled.current && !disabled) {
      const filled = value.replace(/\D/g, "").length;
      const box = inputsRef.current[Math.min(filled, LEN - 1)];
      if (box && document.activeElement === document.body) { box.focus(); box.select(); }
    }
    wasDisabled.current = disabled;
  }, [disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const emit = (arr) => {
    const next = arr.join("").replace(/\D/g, "").slice(0, LEN);
    onChange && onChange(next);
    // fire once per complete code (a paste + its change event must not submit twice)
    if (next.length === LEN && next !== lastCompleted.current) {
      lastCompleted.current = next;
      onComplete && onComplete(next);
    }
    if (next.length < LEN) lastCompleted.current = "";
  };

  const focusAt = (i) => {
    const idx = Math.max(0, Math.min(i, LEN - 1));
    inputsRef.current[idx]?.focus();
  };

  const handleChange = (i, e) => {
    let raw = e.target.value.replace(/\D/g, "");
    const arr = [...digits];

    if (!raw) {
      arr[i] = "";
      emit(arr);
      return;
    }

    // typing over a filled box gives "old+new" — keep just the new digit
    if (raw.length === 2 && digits[i] && raw.startsWith(digits[i])) raw = raw.slice(1);

    // a whole code typed / autofilled into one box flows across the boxes
    if (raw.length >= LEN) {
      emit(raw.slice(0, LEN).split(""));
      focusAt(LEN - 1);
      return;
    }
    let idx = i;
    for (const ch of raw.split("")) {
      if (idx >= LEN) break;
      arr[idx] = ch;
      idx += 1;
    }
    emit(arr);
    focusAt(idx);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = [...digits];
      if (arr[i]) {
        arr[i] = "";
        emit(arr);
      } else if (i > 0) {
        arr[i - 1] = "";
        emit(arr);
        focusAt(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, LEN);
    if (!text) return;
    const arr = Array(LEN).fill("");
    text.split("").forEach((ch, idx) => { arr[idx] = ch; });
    emit(arr);
    focusAt(text.length);
  };

  const full = digits.every(Boolean);
  const cls = `cyt-otp${full ? " full" : ""}${error ? " err" : ""}`;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className={cls} role="group" aria-label="6-digit code">
        {digits.map((d, i) => (
          <React.Fragment key={i}>
            {/* 3 + 3, like the code reads in the email ("123 456") */}
            {i === LEN / 2 && <span className="cyt-otp-sep" aria-hidden="true" />}
            <input
              ref={(el) => (inputsRef.current[i] = el)}
              className={`cyt-otp-box${d ? " filled" : ""}`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={i === 0 ? LEN : 2}
              value={d}
              disabled={disabled}
              aria-label={`Digit ${i + 1} of ${LEN}`}
              aria-invalid={error || undefined}
              onChange={(e) => handleChange(i, e)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
            />
          </React.Fragment>
        ))}
      </div>
    </>
  );
}
