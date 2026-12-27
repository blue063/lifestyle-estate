//! Exercise the deployed Edge modules with in-memory rooms, ephemeral keys and no external sends.
use serde_json::{Value, json};
use std::{env, process::Command};

fn run(adapter: &str) -> Value {
    let out = Command::new(env::var("DENO_BIN").unwrap_or_else(|_| "deno".into()))
        .current_dir(env!("CARGO_MANIFEST_DIR").to_owned() + "/..")
        .args(["eval", "--no-lock", "--node-modules-dir=none", adapter])
        .output()
        .expect("Deno 2 required");
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_slice(&out.stdout).expect("JSON result from Edge adapter")
}

#[test]
fn delayed_gemini_reply_cannot_cross_handoff_or_reopen() {
    let observed = run(r#"
import { finishTurn } from "./supabase/functions/estate/live.ts";
const results=[];
for(const [mode,revision] of [["staff",3],["waiting",3],["closed",3],["ai",5],["ai",3]]){
  let writes=0;
  const tx=async ([query])=>{
    if(query.startsWith("select"))return [{mode,revision}];
    writes++;
    return [];
  };
  tx.json=data=>data;
  const result=await finishTurn({begin:fn=>fn(tx)},"room",3,{text:"reply"},"wait");
  results.push([result,writes]);
}
console.log(JSON.stringify(results));
"#);
    assert_eq!(
        observed,
        json!([[false, 0], [false, 0], [false, 0], [false, 0], [true, 2]])
    );
}

#[test]
fn only_assigned_operator_can_send_and_stale_mode_changes_fail() {
    let observed = run(r#"
import { deskAction } from "./supabase/functions/estate/live.ts";
const events=[];
for(const [action,user,mode] of [["reply","second","staff"],["reply","first","ai"],["mode","first","staff"],["reply","first","staff"]]){
  const tx=([query])=>{
    if(query.startsWith("for "))return [];
    if(query.startsWith("select"))return [{id:"room",revision:9,assigned:"first",mode}];
    if(query.startsWith("insert"))events.push("sent");
    return [{id:1}];
  };
  try {
    await deskAction({begin:fn=>fn(tx)},{action,id:"room",text:"hello",revision:7,mode:"ai"},{user});
  } catch (e) {events.push([e.status,e.message]);}
}
console.log(JSON.stringify(events));
"#);
    assert_eq!(
        observed,
        json!([
            [409, "not_owner"],
            [409, "not_owner"],
            [409, "changed"],
            "sent"
        ])
    );
}

#[test]
fn push_is_payload_free_and_expired_subscriptions_are_removed() {
    let observed = run(r#"
import { pushKey, notifyDevices } from "./supabase/functions/estate/notify.ts";
let stored;
const out={calls:[],removed:[]};
const endpoints=["https://fcm.googleapis.com/example","https://updates.push.services.mozilla.com/expired"];
const sql=([q],v)=>{
  if(q.includes("select d.endpoint")) return endpoints.map(endpoint=>({endpoint}));
  if(q.includes("vault.create_secret")) stored=v;
  if(q.includes("vault.decrypted_secrets")) return stored?[{value:stored}]:[];
  if(q.includes("delete from estate.chat_devices"))out.removed.push(v);
  return [];
};
sql.begin=fn=>fn(sql);
globalThis.fetch=async (url,opts)=>{
  const headers=new Headers(opts.headers);
  const auth=headers.get("authorization");
  out.calls.push([opts.method,opts.body.byteLength,auth.startsWith("vapid t=")&&auth.endsWith(", k="+key),opts.redirect]);
  return new Response(null,{status:url.href===endpoints[1]?410:201});
};
const {key}=await pushKey(sql);
await notifyDevices(sql);
console.log(JSON.stringify(out));
"#);
    assert_eq!(
        observed,
        json!({
            "calls":[["POST",0,true,"error"],["POST",0,true,"error"]],
            "removed":["https://updates.push.services.mozilla.com/expired"]
        })
    );
}
