(()=>{"use strict";
const sb=window.FB_SUPABASE,$=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const status=m=>{const e=$("#ev-role-status");if(e)e.textContent=m||"";};
const activeRoom=()=>$("#room-list .room.active")?.dataset.room||null;
let busy=false;
async function load(){
 const room=activeRoom();if(!sb||!room)return;
 const {data:roles,error}=await sb.from("portal_custom_roles").select("id,name,color,position,permissions").eq("room_id",room).order("position").order("name");
 if(error){status("Unable to load roles: "+error.message);return;}
 const {data:members,error:me}=await sb.from("portal_room_members").select("user_id,member_role").eq("room_id",room);
 if(me){status("Unable to load room members: "+me.message);return;}
 const ids=(members||[]).map(x=>x.user_id);
 let profiles=[];
 if(ids.length){const p=await sb.from("community_profiles").select("user_id,display_name").in("user_id",ids);if(!p.error)profiles=p.data||[];}
 const roleIds=(roles||[]).map(r=>r.id);let assignments=[];if(roleIds.length){const a=await sb.from("portal_custom_role_members").select("role_id,user_id").in("role_id",roleIds);if(!a.error)assignments=a.data||[];}
 const roleList=$("#ev-role-list");
 if(roleList)roleList.innerHTML=(roles||[]).map(r=>'<div class="ev-role-row"><span class="ev-role-chip" style="--role-color:'+esc(r.color)+'">'+esc(r.name)+'</span><small>'+assignments.filter(a=>a.role_id===r.id).length+' members</small><button type="button" data-role-delete="'+r.id+'" aria-label="Delete role">×</button></div>').join("")||'<p class="ev-muted">No custom roles yet.</p>';
 const roleSelect=$("#ev-role-select"),memberSelect=$("#ev-member-select");
 if(roleSelect)roleSelect.innerHTML='<option value="">Select a role</option>'+(roles||[]).map(r=>'<option value="'+r.id+'">'+esc(r.name)+'</option>').join("");
 if(memberSelect)memberSelect.innerHTML='<option value="">Select a room member</option>'+(members||[]).map(m=>{const p=profiles.find(x=>x.user_id===m.user_id);return '<option value="'+m.user_id+'">'+esc(p?.display_name||m.user_id.slice(0,8))+' · '+esc(m.member_role)+'</option>';}).join("");
}
async function create(){
 if(busy)return;const room=activeRoom(),name=$("#ev-role-name")?.value.trim(),color=$("#ev-role-color")?.value||"#5865F2",send=$("#ev-role-can-send")?.checked!==false;
 if(!room){status("Select a room first.");return;}if(!name||name.length<2){status("Role name must be at least 2 characters.");return;}
 busy=true;try{const {error}=await sb.from("portal_custom_roles").insert({room_id:room,name,color,created_by:(await sb.auth.getUser()).data.user.id,permissions:{view_room:true,send_messages:send,manage_messages:false,manage_members:false}});if(error)throw error;$("#ev-role-name").value="";status("Role created.");await load();}catch(e){status(e.message||"Could not create role.");}finally{busy=false;}
}
async function assign(){
 const role=$("#ev-role-select")?.value,user=$("#ev-member-select")?.value;if(!role||!user){status("Choose both a role and a member.");return;}
 const {data:{user:actor}}=await sb.auth.getUser();
 const {error}=await sb.from("portal_custom_role_members").upsert({role_id:role,user_id:user,assigned_by:actor.id},{onConflict:"role_id,user_id"});
 status(error?"Unable to assign role: "+error.message:"Role assigned.");if(!error)await load();
}
async function remove(id){if(!confirm("Delete this role and its assignments?"))return;const {error}=await sb.from("portal_custom_roles").delete().eq("id",id);status(error?"Unable to delete role: "+error.message:"Role deleted.");if(!error)await load();}
$("#ev-role-create")?.addEventListener("click",create);
$("#ev-role-assign")?.addEventListener("click",assign);
$("#ev-role-list")?.addEventListener("click",e=>{const b=e.target.closest("[data-role-delete]");if(b)remove(b.dataset.roleDelete);});
const list=$("#room-list");if(list)new MutationObserver(()=>load()).observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
$("#refresh-room")?.addEventListener("click",load);
sb?.auth.getUser().then(({data})=>{if(data?.user)load();});
})();