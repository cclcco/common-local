"use client";
// app/page.tsx — Common Local coming soon page
// Wire the TODO line to Supabase when ready

export default function LandingPage() {
  function handleSubmit() {
    const input = document.getElementById("email") as HTMLInputElement;
    if (!input?.value || !input.value.includes("@")) {
      input?.focus();
      return;
    }
    const row = document.getElementById("form-row");
    const success = document.getElementById("form-success");
    const note = document.getElementById("form-note");
    if (row) row.style.display = "none";
    if (success) success.style.display = "block";
    if (note) note.style.display = "none";
    // TODO: await supabase.from('waitlist').insert({ email: input.value })
    console.log("Email captured:", input.value);
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300;1,9..144,400&family=DM+Sans:wght@300;400;500&display=swap');
        :root{--green:#0F6E56;--cream:#FAF6EE;--charcoal:#1C1A16;--mid:#6B6558}
        .cl-body{background:var(--cream);font-family:'DM Sans',sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;position:relative}
        .cl-rings{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}
        .cl-ring{position:absolute;border-radius:50%;border:1px solid rgba(200,118,26,.1);transform:translate(-50%,-50%)}
        .cl-ring-1{width:600px;height:600px}
        .cl-ring-2{width:400px;height:400px;border-color:rgba(200,118,26,.15)}
        .cl-wrap{position:relative;text-align:center;max-width:480px;width:100%;z-index:1}
        .cl-logo{display:inline-flex;align-items:center;gap:10px;margin-bottom:52px;animation:cl-up .6s ease .1s both}
        .cl-logo-mark{width:34px;height:34px;background:var(--green);border-radius:8px;display:flex;align-items:center;justify-content:center}
        .cl-logo-name{font-family:'Fraunces',serif;font-size:16px;font-weight:700;color:var(--charcoal);letter-spacing:-.02em}
        .cl-headline{font-family:'Fraunces',serif;font-size:clamp(42px,9vw,80px);font-weight:300;line-height:1.05;letter-spacing:-.03em;color:var(--charcoal);margin-bottom:20px;animation:cl-up .7s ease .2s both}
        .cl-headline em{font-style:italic;color:var(--green)}
        .cl-sub{font-size:15px;color:var(--mid);line-height:1.6;margin-bottom:44px;animation:cl-up .6s ease .3s both}
        .cl-form-wrap{animation:cl-up .6s ease .4s both}
        .cl-form-label{font-size:11px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--mid);display:block;margin-bottom:10px;text-align:left}
        .cl-form-row{display:flex;border:1.5px solid var(--charcoal);border-radius:10px;overflow:hidden;background:#fff;transition:box-shadow .2s}
        .cl-form-row:focus-within{box-shadow:0 0 0 3px rgba(15,110,86,.18)}
        .cl-form-input{flex:1;border:none;outline:none;padding:13px 16px;font-family:'DM Sans',sans-serif;font-size:14px;color:var(--charcoal);background:transparent}
        .cl-form-input::placeholder{color:#bbb}
        .cl-form-btn{background:var(--green);color:#fff;border:none;padding:13px 20px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;transition:background .2s;white-space:nowrap}
        .cl-form-btn:hover{background:#0d5c47}
        .cl-form-note{font-size:12px;color:var(--mid);margin-top:10px;text-align:center}
        .cl-form-success{display:none;background:var(--green);color:#fff;border-radius:10px;padding:14px 20px;font-size:14px;font-weight:500}
        .cl-footer{position:fixed;bottom:28px;left:0;right:0;text-align:center;font-size:12px;color:var(--mid);animation:cl-up .5s ease .6s both}
        @keyframes cl-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @media(max-width:480px){.cl-ring-1{width:360px;height:360px}.cl-ring-2{width:240px;height:240px}}
      `}</style>

      <div className="cl-body">
        <div className="cl-rings">
          <div className="cl-ring cl-ring-1" />
          <div className="cl-ring cl-ring-2" />
        </div>

        <div className="cl-wrap">
          <div className="cl-logo">
            <div className="cl-logo-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
            </div>
            <div className="cl-logo-name">Common Local</div>
          </div>

          <h1 className="cl-headline">
            Something
            <br />
            <em>good</em>
            <br />
            is coming.
          </h1>

          <p className="cl-sub">Port Hedland · South Hedland · Wedgefield</p>

          <div className="cl-form-wrap">
            <label className="cl-form-label" htmlFor="email">
              Be the first to know
            </label>
            <div className="cl-form-row" id="form-row">
              <input
                className="cl-form-input"
                type="email"
                id="email"
                placeholder="your@email.com.au"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
              />
              <button className="cl-form-btn" onClick={handleSubmit}>
                Notify me
              </button>
            </div>
            <div className="cl-form-success" id="form-success">
              ✓ We&apos;ll be in touch.
            </div>
            <p className="cl-form-note" id="form-note">
              We&apos;ll let you know when we launch.
            </p>
          </div>
        </div>

        <div className="cl-footer">
          © 2026 Common Local &nbsp;·&nbsp; Western Australia
        </div>
      </div>
    </>
  );
}
