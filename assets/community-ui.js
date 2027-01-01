(()=>{"use strict";
const $=s=>document.querySelector(s);
const shell=$("#app"),search=$("#room-search");
$("#composer-form")?.addEventListener("submit",e=>e.preventDefault());
$("#mobile-menu")?.addEventListener("click",()=>shell?.classList.toggle("menu-open"));
$("#mobile-backdrop")?.addEventListener("click",()=>shell?.classList.remove("menu-open"));
search?.addEventListener("input",()=>{const q=search.value.trim().toLocaleLowerCase();document.querySelectorAll("#room-list [data-room]").forEach(b=>b.hidden=!b.textContent.toLocaleLowerCase().includes(q));});
$("#refresh-room")?.addEventListener("click",()=>{const b=$("#refresh-room");b.classList.add("is-refreshing");setTimeout(()=>b.classList.remove("is-refreshing"),350);});
const sb=window.supabase?.createClient("https://cctfavuavrbhgmlgtahg.supabase.co","sb_publishable_hjpAeJNedMGWkRAVQh3Ugg_Wy757Ydk",{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
if(sb){sb.auth.getUser().then(({data})=>{const u=data?.user;if(!u)return;const name=u.user_metadata?.full_name||u.user_metadata?.name||u.email||"عضو";const el=$("#self-name"),av=$("#self-avatar");if(el)el.textContent=name;if(av)av.textContent=name.split(/[ @._-]/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"FB";});}
const observer=new MutationObserver(()=>{const title=$("#room-heading")?.textContent;if(title&&$("#side-room-title"))$("#side-room-title").textContent=title;});
if($("#room-heading"))observer.observe($("#room-heading"),{childList:true,subtree:true,characterData:true});
})();