/**
 * Cloudflare Worker: public card publishing API.
 *
 * Required Worker secrets/vars:
 *   GITHUB_TOKEN  (Secret; fine-grained PAT, Contents: Read and write)
 *   GITHUB_OWNER  (Variable; GitHub username or organization)
 *   GITHUB_REPO   (Variable; repository name)
 *   GITHUB_BRANCH (Variable; usually main)
 *   SITE_ORIGIN   (Variable; exact Pages origin, e.g. https://user.github.io)
 *   ALLOWED_ORIGIN (Variable; exact public site origin; e.g. https://user.github.io)
 *
 * Deploy with `wrangler deploy`. Never put GITHUB_TOKEN in frontend code.
 */
const THEMES = {
  birthday: ["🎂", "birthday"], october: ["🌷", "october"],
  teacher: ["📚", "teacher"], march: ["🌸", "march"],
  men: ["💙", "men"], christmas: ["🎄", "christmas"],
  valentine: ["💗", "valentine"], tet: ["🧧", "tet"]
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
function fileName(title) {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase()
    .replace(/[^a-z0-9-_ ]/g,"").trim().replace(/\s+/g,"-")
    .replace(/-+/g,"-").slice(0,75) || "thiep-cua-ban";
}
function renderCard(d) {
  const [emoji, defaultTheme] = THEMES[d.theme] || THEMES.birthday;
  const cls = ["birthday","october","teacher","march","men","christmas","valentine","tet","lavender","ocean","sunset"].includes(d.custom) ? d.custom : defaultTheme;
  const date = d.date ? new Date(`${d.date}T00:00:00`).toLocaleDateString("vi-VN") : "";
  const css = `
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f5f3fb;font-family:Arial,sans-serif;color:#302b40}
  .card{--a:#fff1f2;--b:#f9d5df;--ink:#783d5a;position:relative;overflow:hidden;width:min(680px,100%);min-height:560px;padding:55px 35px;border-radius:28px;text-align:center;background:radial-gradient(circle at 10% 10%,#fff 0,transparent 32%),linear-gradient(145deg,var(--a),var(--b));color:var(--ink);box-shadow:0 25px 80px #30205024;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .card h1{font:700 clamp(30px,6vw,48px) Georgia,serif;margin:15px 0;overflow-wrap:anywhere}.emoji{font-size:64px}.kicker{letter-spacing:3px;font-size:11px}.to{font-weight:bold}.orn{font-size:34px}.message{font:20px/1.8 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;max-width:540px}.date,.from{font-size:14px;margin:12px}.from{font-weight:bold}.decor{position:absolute;top:20px;letter-spacing:20px;opacity:.45}.bottom{top:auto;bottom:18px}
  .october,.march{--a:#fff2f5;--b:#f5c7d8;--ink:#9a4669}.teacher{--a:#fff8e9;--b:#e8d4a5;--ink:#76572d}.men,.ocean{--a:#e8f5ff;--b:#b8d8f5;--ink:#244e78}.christmas{--a:#f1fff5;--b:#b9dfc8;--ink:#245c3e}.valentine{--a:#fff0f6;--b:#f6bfd7;--ink:#a23e69}.tet{--a:#fff4d8;--b:#efbd6c;--ink:#9b351f}.lavender{--a:#f5efff;--b:#d9c5f5;--ink:#60428a}.sunset{--a:#fff0e6;--b:#f4b58e;--ink:#8c482c}`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f5d5e2"><title>${esc(d.title)}</title><style>${css}</style></head><body><main class="card ${cls}"><div class="decor">✦　✧　✦</div><div class="emoji">${emoji}</div><p class="kicker">A SPECIAL GREETING FOR YOU</p><h1>${esc(d.title)}</h1><p class="to">${d.recipient?"Thân gửi "+esc(d.recipient):"Thân gửi bạn"}</p><div class="orn">❦</div><p class="message">${esc(d.message).replace(/\r?\n/g,"<br>")}</p><p class="date">${esc(date)}</p><p class="from">${d.sender?"Thân mến, "+esc(d.sender):"Thân mến"}</p><div class="decor bottom">✧　✦　✧</div></main></body></html>`;
}
function json(data,status,headers){return new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "";
    const cors = {
      "Access-Control-Allow-Origin": origin === allowed ? origin : "null",
      "Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type",
      "Vary":"Origin"
    };
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
    if (origin !== allowed) return json({error:"Origin không được phép."},403,cors);
    const url = new URL(request.url);
    if (url.pathname !== "/api/cards" || request.method !== "POST") return json({error:"Không tìm thấy API."},404,cors);
    if (!env.GITHUB_TOKEN || !env.GITHUB_OWNER || !env.GITHUB_REPO || !env.GITHUB_BRANCH || !env.SITE_ORIGIN)
      return json({error:"Máy chủ chưa được cấu hình đầy đủ."},500,cors);
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 12000) return json({error:"Nội dung gửi lên quá lớn."},413,cors);
    let d;
    try { d = await request.json(); } catch { return json({error:"JSON không hợp lệ."},400,cors); }
    if (!d || typeof d.title !== "string" || typeof d.message !== "string" || !d.title.trim() || !d.message.trim())
      return json({error:"Cần nhập tiêu đề và lời chúc."},400,cors);
    if (d.title.length > 90 || d.message.length > 1800 || (d.recipient||"").length > 70 || (d.sender||"").length > 70)
      return json({error:"Một hoặc nhiều trường vượt quá giới hạn."},400,cors);
    const filename = fileName(d.title) + ".html";
    const path = `cards/${filename}`;
    const api = `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
    const ghHeaders = {
      "Authorization":`Bearer ${env.GITHUB_TOKEN}`,
      "Accept":"application/vnd.github+json",
      "X-GitHub-Api-Version":"2022-11-28",
      "User-Agent":"ThiepXinh-Publisher"
    };
    try {
      const check = await fetch(`${api}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`,{headers:ghHeaders});
      let sha;
      if (check.ok) sha = (await check.json()).sha;
      else if (check.status !== 404) {
        const err = await check.json().catch(()=>({}));
        return json({error:err.message || "Không thể kiểm tra file trên GitHub."},502,cors);
      }
      const bytes = new TextEncoder().encode(renderCard(d));
      let binary = ""; for (const b of bytes) binary += String.fromCharCode(b);
      const payload = {message:`Tạo thiệp: ${d.title.slice(0,80)}`,content:btoa(binary),branch:env.GITHUB_BRANCH};
      if (sha) payload.sha = sha;
      const put = await fetch(api,{method:"PUT",headers:{...ghHeaders,"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result = await put.json().catch(()=>({}));
      if (!put.ok) return json({error:result.message || `GitHub API lỗi ${put.status}.`},502,cors);
      const site = env.SITE_ORIGIN.replace(/\/+$/,"");
      const repoPath = env.GITHUB_REPO.toLowerCase() === `${env.GITHUB_OWNER}.github.io`.toLowerCase() ? "" : `/${encodeURIComponent(env.GITHUB_REPO)}`;
      const cardUrl = `${site}${repoPath}/cards/${encodeURIComponent(filename)}`;
      return json({ok:true,path,url:cardUrl},200,cors);
    } catch (e) {
      return json({error:"Không thể kết nối GitHub. Vui lòng thử lại."},502,cors);
    }
  }
};
