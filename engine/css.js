// Sidens CSS. Farver og fonte kommer fra skindets CSS-variabler, som runtime sætter.

export const CSS = `
:root{--bg:#e7ede6;--fg:#2f2a26;--kort:#fff;--kortTekst:#2f2a26;--accent:#3f7359;--accentTekst:#fff;--daempet:#6b645c;--linje:#d3d6c9;--boble:#fff;--bobleTekst:#2f2a26;--skygge:0 6px 18px rgba(0,0,0,.15);--display:system-ui,sans-serif;--tekst:system-ui,sans-serif}
[hidden]{display:none!important}
html{scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{background:var(--bg);color:var(--fg);margin:0}
.app{background:var(--bg);color:var(--fg);font-family:var(--tekst);font-size:1.05rem;line-height:1.55;min-height:100%}
.app *{box-sizing:border-box}
.app h1,.app h2,.app legend{font-family:var(--display);text-wrap:balance;line-height:1.1}
.app p{margin:0}
.app p+p{margin-top:.6em}
.app button,.app input{font:inherit}
.app :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.wrap{max-width:62rem;margin:0 auto;padding-block:3.5rem 2.5rem;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:1rem}
.eyebrow{font-size:.8rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--daempet)}
.app h1{font-size:clamp(2.2rem,6vw,4rem);font-weight:600;margin:0;letter-spacing:-.01em}
.under{font-size:clamp(1.1rem,2.2vw,1.4rem);color:var(--daempet);max-width:40em}
.intro{max-width:40em}
.vejledning{display:flex;flex-wrap:wrap;gap:.6rem 1.2rem;align-items:center;color:var(--daempet);font-size:.95rem}
.kbd{display:inline-block;border:1px solid var(--linje);border-bottom-width:3px;border-radius:7px;padding:0 .45em;font-weight:700;color:var(--fg);background:var(--kort)}
.skind{display:flex;gap:4px;border:1px solid var(--linje);border-radius:999px;padding:3px;background:var(--kort)}
.skind button{border:0;background:transparent;color:var(--kortTekst);border-radius:999px;padding:.3rem .9rem;font-weight:600;cursor:pointer}
.skind button[aria-pressed=true]{background:var(--accent);color:var(--accentTekst)}
.scene{position:relative;content-visibility:auto}
.stage{position:sticky;top:0;height:100vh;height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}
.box{position:relative;width:min(100%,calc(100vh * 16 / 9));width:min(100%,calc(100svh * 16 / 9))}
.frame{position:relative;width:100%;aspect-ratio:16/9;max-width:100%}
.frame svg{display:block;width:100%;height:100%}
.overlay{position:absolute;inset:0;pointer-events:none}
.caption{position:absolute;left:3%;bottom:4%;width:min(32em,46%);pointer-events:none}
.tp-top .caption{bottom:auto;top:4%}
.tp-hoejre .caption{left:auto;right:3%;bottom:calc(4% + 3.2rem)}
.tp-venstre .caption{bottom:auto;top:50%;transform:translateY(-50%)}
.card{background:var(--kort);color:var(--kortTekst);border-radius:18px;padding:1rem 1.25rem;box-shadow:var(--skygge);font-size:clamp(.95rem,1.45vw,1.3rem);line-height:1.45;pointer-events:auto}
.card strong{font-weight:800}
.chapter{font-family:var(--display);font-size:.75em;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--daempet);margin-bottom:.25rem}
.widgets{position:absolute;right:3%;top:4%;width:min(22em,40%)}
.tp-hoejre .widgets{right:auto;left:3%}
.tp-venstre .widgets{right:auto;left:3%;top:auto;bottom:6%}
.widget{background:var(--kort);color:var(--kortTekst);border:0;border-radius:18px;padding:1rem 1.1rem;box-shadow:var(--skygge);margin:0;display:flex;flex-direction:column;gap:.6rem;font-size:clamp(.9rem,1.25vw,1.1rem)}
.widget legend,.widget label{font-family:var(--display);font-weight:600;font-size:1.05em;padding:0;float:left;width:100%}
.widget .raekke{display:flex;align-items:center;gap:.8rem}
.widget input[type=range]{flex:1;min-width:0;accent-color:var(--accent)}
.widget output{font-family:var(--display);font-weight:600;min-width:5.5em;text-align:right;font-variant-numeric:tabular-nums}
.widget .svar{display:flex;flex-direction:column;gap:.4rem;clear:both}
.widget button{text-align:left;border:2px solid var(--linje);background:transparent;color:var(--kortTekst);border-radius:12px;padding:.45rem .8rem;cursor:pointer;font-weight:600}
.widget button:hover{border-color:var(--accent)}
.widget button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accentTekst)}
.widget button.rigtig{border-color:var(--accent)}
.widget button.forkert{background:transparent;color:var(--kortTekst);border-style:dashed}
.forklaring:empty{display:none}
.bubble{position:absolute;left:0;top:0;max-width:min(18em,40%);width:max-content;background:var(--boble);color:var(--bobleTekst);border-radius:16px;padding:.45em .8em;font-family:var(--display);font-weight:500;font-size:clamp(.75rem,1.35vw,1.15rem);line-height:1.3;box-shadow:var(--skygge);pointer-events:none;isolation:isolate}
.bubble::after{content:"";position:absolute;z-index:-1;bottom:-8px;left:calc(var(--tail,50%) - 9px);width:18px;height:18px;background:var(--boble);transform:rotate(45deg);border-radius:3px}
.bubble.under::after{bottom:auto;top:-8px}
.bubble.detalje{pointer-events:auto;font-family:var(--tekst);font-weight:600;max-width:min(22em,50%)}
.detalje-mål{cursor:pointer}
.detalje-mål:focus{outline:none}
.detalje-mål:focus-visible{outline:3px solid var(--accent)}
.nav{position:fixed;right:max(10px,env(safe-area-inset-right,0px));top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:8px;z-index:5}
.nav .dot{width:12px;height:12px;border-radius:50%;border:2px solid var(--daempet);background:transparent;padding:0;cursor:pointer;opacity:.8}
.nav .dot[aria-current=true]{background:var(--accent);border-color:var(--accent);opacity:1}
.knapper{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));display:flex;gap:6px;z-index:5}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vejledning .auto{border:0;background:var(--accent);color:var(--accentTekst);border-radius:999px;padding:.45rem 1.1rem;font-weight:700;font-size:1rem;cursor:pointer;box-shadow:var(--skygge)}
.vejledning .auto[aria-pressed=true]{background:var(--kort);color:var(--kortTekst);outline:2px solid var(--accent)}
.knapper .auto[aria-pressed=true]{background:var(--accent);color:var(--accentTekst)}
.knapper button{border:1px solid var(--linje);background:var(--kort);color:var(--kortTekst);border-radius:12px;padding:.45rem .8rem;font-weight:700;cursor:pointer;box-shadow:var(--skygge)}
.slut .kilder{font-size:.9rem;color:var(--daempet);padding-left:1.2rem;margin:0}
@media (max-width:760px),(max-aspect-ratio:1/1){
 .stage{justify-content:flex-start;padding-top:max(8px,env(safe-area-inset-top,0px))}
 .caption,.widgets,.tp-top .caption,.tp-hoejre .caption,.tp-venstre .caption,.tp-hoejre .widgets,.tp-venstre .widgets{position:static;width:auto;transform:none;margin:10px max(16px,env(safe-area-inset-left,0px)) 0 max(16px,env(safe-area-inset-right,0px));align-self:stretch}
 .nav{display:none}
 .frame{aspect-ratio:1/1}
 .bubble{font-size:.72rem;max-width:55%}
}
`;
