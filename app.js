const $ = id => document.getElementById(id);
const themes = {
  birthday:{emoji:"🎂",name:"Sinh nhật",cls:"birthday"},
  october:{emoji:"🌷",name:"20/10",cls:"october"},
  teacher:{emoji:"📚",name:"20/11",cls:"teacher"},
  march:{emoji:"🌸",name:"8/3",cls:"march"},
  men:{emoji:"💙",name:"19/11",cls:"men"},
  christmas:{emoji:"🎄",name:"Giáng sinh",cls:"christmas"},
  valentine:{emoji:"💗",name:"Valentine",cls:"valentine"},
  tet:{emoji:"🧧",name:"Tết",cls:"tet"}
};
let qrInstance = null;
function getData(){
  return {
    title:$("title").value.trim(), recipient:$("recipient").value.trim(),
    sender:$("sender").value.trim(), message:$("message").value.trim(),
    date:$("eventDate").value, theme:document.querySelector('input[name="theme"]:checked').value,
    custom:$("customTheme").value
  };
}
function updatePreview(){
  const d=getData(), t=themes[d.theme];
  $("previewEmoji").textContent=t.emoji;
  $("previewTitle").textContent=d.title||"Chúc mừng sinh nhật!";
  $("previewTo").textContent=d.recipient?`Thân gửi ${d.recipient}`:"Thân gửi bạn";
  $("previewMessage").textContent=d.message||"Chúc bạn luôn vui vẻ, mạnh khỏe và gặp thật nhiều điều tuyệt vời trong cuộc sống!";
  $("previewFrom").textContent=d.sender?`Thân mến, ${d.sender}`:"Thân mến, Người gửi";
  $("previewDate").textContent=d.date?new Date(d.date+"T00:00:00").toLocaleDateString("vi-VN"):"";
  $("previewCard").className="greeting-card "+(d.custom||t.cls);
}
document.querySelectorAll("#cardForm input,#cardForm textarea,#cardForm select").forEach(el=>el.addEventListener("input",updatePreview));
$("previewBtn").addEventListener("click",()=>{updatePreview();$("previewCard").scrollIntoView({behavior:"smooth",block:"center"});});

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function makeCardHtml(d){
  const t=themes[d.theme], cls=d.custom||t.cls;
  const date=d.date?new Date(d.date+"T00:00:00").toLocaleDateString("vi-VN"):"";
  // Self-contained HTML: CSS and card data are embedded in this file.
  const styles=`
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f5f3fb;font-family:Arial,sans-serif;color:#302b40}
  .card{--a:#fff1f2;--b:#f9d5df;--ink:#783d5a;position:relative;overflow:hidden;width:min(680px,100%);min-height:560px;padding:55px 35px;border-radius:28px;text-align:center;background:radial-gradient(circle at 10% 10%,#fff 0,transparent 32%),linear-gradient(145deg,var(--a),var(--b));color:var(--ink);box-shadow:0 25px 80px #30205024;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .card h1{font:700 clamp(30px,6vw,48px) Georgia,serif;margin:15px 0;overflow-wrap:anywhere}.emoji{font-size:64px}.kicker{letter-spacing:3px;font-size:11px}.to{font-weight:bold}.orn{font-size:34px}.message{font:20px/1.8 Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;max-width:540px}.date,.from{font-size:14px;margin:12px}.from{font-weight:bold}.decor{position:absolute;top:20px;letter-spacing:20px;opacity:.45}.bottom{top:auto;bottom:18px}
  .october,.march{--a:#fff2f5;--b:#f5c7d8;--ink:#9a4669}.teacher{--a:#fff8e9;--b:#e8d4a5;--ink:#76572d}.men,.ocean{--a:#e8f5ff;--b:#b8d8f5;--ink:#244e78}.christmas{--a:#f1fff5;--b:#b9dfc8;--ink:#245c3e}.valentine{--a:#fff0f6;--b:#f6bfd7;--ink:#a23e69}.tet{--a:#fff4d8;--b:#efbd6c;--ink:#9b351f}.lavender{--a:#f5efff;--b:#d9c5f5;--ink:#60428a}.sunset{--a:#fff0e6;--b:#f4b58e;--ink:#8c482c}
  `;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f5d5e2"><title>${escapeHtml(d.title)}</title><style>${styles}</style></head><body><main class="card ${cls}"><div class="decor">✦　✧　✦</div><div class="emoji">${t.emoji}</div><p class="kicker">A SPECIAL GREETING FOR YOU</p><h1>${escapeHtml(d.title)}</h1><p class="to">${d.recipient?"Thân gửi "+escapeHtml(d.recipient):"Thân gửi bạn"}</p><div class="orn">❦</div><p class="message">${escapeHtml(d.message).replace(/\n/g,"<br>")}</p><p class="date">${escapeHtml(date)}</p><p class="from">${d.sender?"Thân mến, "+escapeHtml(d.sender):"Thân mến"}</p><div class="decor bottom">✧　✦　✧</div></main></body></html>`;
}
function setStatus(msg,type=""){const el=$("status");el.textContent=msg;el.className="status "+type;}
function safeFileName(title){
  let s=title.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D");
  s=s.toLowerCase().replace(/[^a-z0-9-_ ]/g,"").trim().replace(/\s+/g,"-").replace(/-+/g,"-");
  return (s||"thiep-cua-ban").slice(0,75)+".html";
}
function base64Utf8(str){const bytes=new TextEncoder().encode(str);let binary="";bytes.forEach(b=>binary+=String.fromCharCode(b));return btoa(binary);}
$("cardForm").addEventListener("submit",async e=>{
  e.preventDefault();updatePreview();
  const d=getData(), workerUrl=$("workerUrl").value.trim().replace(/\/+$/,"");
  if(!d.title||!d.message){setStatus("Vui lòng nhập tiêu đề và lời chúc.","error");return;}
  if(!workerUrl){setStatus("Hãy nhập địa chỉ Cloudflare Worker do quản trị viên cung cấp.","error");return;}
  let parsed;
  try{parsed=new URL(workerUrl);if(parsed.protocol!=="https:")throw new Error();}
  catch{setStatus("Địa chỉ Worker không hợp lệ. Hãy dùng URL HTTPS.","error");return;}
  const btn=$("publishBtn");btn.disabled=true;btn.textContent="Đang xuất bản...";
  $("result").classList.add("hidden");setStatus("Đang gửi thiệp tới dịch vụ xuất bản...");
  try{
    const response=await fetch(workerUrl+"/api/cards",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(d)});
    const result=await response.json().catch(()=>({error:"Phản hồi máy chủ không hợp lệ"}));
    if(!response.ok)throw new Error(result.error||`Máy chủ báo lỗi ${response.status}`);
    const url=result.url;
    if(!url)throw new Error("Máy chủ chưa trả về đường dẫn thiệp.");
    $("cardLink").href=url;$("cardLink").textContent=url;
    $("qrcode").innerHTML="";
    if(typeof QRCode==="undefined")throw new Error("Không tải được thư viện QR. Kiểm tra kết nối Internet rồi thử lại.");
    qrInstance=new QRCode($("qrcode"),{text:url,width:200,height:200,colorDark:"#241b35",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H});
    $("result").classList.remove("hidden");
    setStatus("Đã xuất bản thiệp thành công lên GitHub.","success");
  }catch(err){setStatus("Lỗi: "+err.message,"error");}
  finally{btn.disabled=false;btn.textContent="✨ Xuất bản thiệp";}
});
$("downloadQr").addEventListener("click",()=>{
  const canvas=$("qrcode").querySelector("canvas"), img=$("qrcode").querySelector("img");
  const data=canvas?canvas.toDataURL("image/png"):img?.src;
  if(!data){setStatus("Chưa có mã QR để tải.","error");return;}
  const a=document.createElement("a");a.href=data;a.download="ma-qr-thiep.png";a.click();
});
updatePreview();
