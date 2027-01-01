(()=>{"use strict";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shell=$("#app"),search=$("#room-search");
$("#composer-form")?.addEventListener("submit",e=>e.preventDefault());
$("#mobile-menu")?.addEventListener("click",()=>shell?.classList.toggle("menu-open"));
$("#mobile-backdrop")?.addEventListener("click",()=>shell?.classList.remove("menu-open"));
search?.addEventListener("input",()=>{const q=search.value.trim().toLocaleLowerCase();document.querySelectorAll("#room-list [data-room]").forEach(b=>b.hidden=!b.textContent.toLocaleLowerCase().includes(q));});
$("#user-logout")?.addEventListener("click",async()=>{await client.auth.signOut();location.reload();});
$("#logout-top")?.addEventListener("click",async()=>{await client.auth.signOut();location.reload();});
const client=window.supabase?.createClient("https://cctfavuavrbhgmlgtahg.supabase.co","sb_publishable_hjpAeJNedMGWkRAVQh3Ugg_Wy757Ydk",{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let userId=null,channel=null,currentRoom=null;
const paint=rows=>{const root=$("#messages");if(!root)return;root.innerHTML=rows.length?rows.map(m=>'<article class="msg '+(m.user_id===userId?"mine":"")+'"><div class="post-body">'+esc(m.body)+'</div><small>'+(m.user_id===userId?"أنت":"عضو")+' · '+new Date(m.created_at).toLocaleString("ar-JO")+'</small></article>').join(""):'<div class="welcome-state"><div class="welcome-symbol">#</div><h2>بداية محادثة جديدة</h2><p>شارك أول رسالة في هذه المساحة.</p></div>';root.scrollTop=root.scrollHeight;};
async function refresh(){if(window.communityFeatureMode)return;const active=$("#room-list .room.active"),id=active?.dataset.room;if(!client||!id)return;currentRoom=id;const {data,error}=await client.from("portal_room_messages").select("id,user_id,body,created_at").eq("room_id",id).order("created_at",{ascending:true}).limit(150);if(!error&&currentRoom===id)paint(data||[]);}
function watchRoom(){const id=$("#room-list .room.active")?.dataset.room;if(!id||id===currentRoom)return;currentRoom=id;if(channel)client.removeChannel(channel);refresh();channel=client.channel("community-ui-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"portal_room_messages",filter:"room_id=eq."+id},refresh).subscribe();}
$("#refresh-room")?.addEventListener("click",refresh);
if(client){client.auth.getUser().then(({data})=>{userId=data?.user?.id||null;const u=data?.user;if(u){const name=u.user_metadata?.full_name||u.user_metadata?.name||u.email||"عضو";if($("#self-name"))$("#self-name").textContent=name;if($("#self-avatar"))$("#self-avatar").textContent=name.split(/[ @._-]/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"FB";}});}
if($("#room-list"))new MutationObserver(()=>watchRoom()).observe($("#room-list"),{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
if($("#room-heading"))new MutationObserver(()=>{if($("#side-room-title"))$("#side-room-title").textContent=$("#room-heading").textContent;}).observe($("#room-heading"),{childList:true,subtree:true,characterData:true});
})();