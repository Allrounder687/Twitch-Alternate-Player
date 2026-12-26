import argparse, os, re, pathlib, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description="Offline release smoke test for an unpacked Twitch Alternate Player build.")
parser.add_argument("--chromium", required=True, help="Chromium/Chrome for Testing executable (not your everyday browser profile)")
parser.add_argument("--ffmpeg", default="ffmpeg", help="FFmpeg executable for a synthetic silent clip")
args=parser.parse_args()
q=pathlib.Path(tempfile.mkdtemp(prefix="twitch-release-qa-"))
dist=pathlib.Path(__file__).resolve().parents[1]/"dist"
assert (dist/"manifest.json").is_file(), "Run npm run build first"
(q/"fixture_hls").mkdir()
subprocess.run([args.ffmpeg,"-hide_banner","-loglevel","error","-y","-f","lavfi","-i","testsrc2=size=320x180:rate=15","-t","20","-an","-c:v","libx264","-preset","ultrafast","-g","30","-hls_time","2","-hls_list_size","0","-hls_segment_filename",str(q/"fixture_hls"/"s%02d.ts"),str(q/"fixture_hls"/"stream.m3u8")],check=True)
print("Disposable QA workspace:",q,flush=True)
fixture=q/"release-2.0.1-final-smoke-3"
fixture.mkdir(exist_ok=True)
# A disposable copy of the exact built extension.
shutil.copytree(dist,fixture,dirs_exist_ok=True)
chrome=pathlib.Path(args.chromium).resolve(strict=True)
def log(*a): print(*a,flush=True)
def launch(p,ext,profile):
 c=p.chromium.launch_persistent_context(str(profile),executable_path=str(chrome),headless=True,
  ignore_default_args=["--disable-extensions"],args=["--enable-unsafe-extension-debugging",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost","--disable-background-networking","--no-first-run","--mute-audio"],timeout=30000)
 c.set_default_timeout(12000)
 manager=c.new_page(); manager.goto("chrome://extensions")
 toggle=manager.locator("#devMode")
 if not toggle.evaluate("(e)=>e.checked"): toggle.click()
 cdp=c.browser.new_browser_cdp_session()
 eid=cdp.send("Extensions.loadUnpacked",{"path":str(ext)})["id"]
 worker=c.service_workers[0] if c.service_workers else c.wait_for_event("serviceworker",timeout=20000)
 page=c.new_page(); page.goto("chrome-extension://"+eid+"/popup.html")
 page.get_by_role("heading",name="Twitch Player").wait_for()
 page.wait_for_timeout(1000)
 return c,worker,eid,page
html="""<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;background:#18181b'><div class="video-player__container" style="position:relative;width:1200px;height:720px"><video id="native-video" muted></video><div data-a-target="player-controls-right"></div></div></body></html>"""
with sync_playwright() as p:
 c,w,eid,pg=launch(p,fixture,q/"release-profile-2.0.1-final-3")
 log("FRESH_ID",eid,"VERSION",pg.evaluate("chrome.runtime.getManifest().version"))
 assert eid in pg.evaluate("async()=>await chrome.runtime.sendMessage({action:'GET_OAUTH_REDIRECT_URL'})")["redirectUrl"]
 # Simulate only the anonymous access-token request. No real network traffic.
 w.evaluate("""()=>{globalThis.qaTokens=0;globalThis.fetch=(url,opts)=>{if(String(url).startsWith('https://gql.twitch.tv/gql')){globalThis.qaTokens++;return Promise.resolve(new Response(JSON.stringify({data:{streamPlaybackAccessToken:{value:'dummy',signature:'dummy'}}}),{status:200,headers:{'Content-Type':'application/json'}}))}return Promise.reject(new Error('External network blocked in QA'))}}""")
 pg.evaluate("async()=>{await chrome.storage.sync.set({isEnabled:true,chatEnabled:true,autoClaimPoints:false,multiStreams:['qa_secondary_one','qa_secondary_two','qa_secondary_three']})}")
 routes=[]
 held=[]
 chat_stub_ready=False
 def route(r):
  u=r.request.url
  # Only fixture requests get data; nothing is forwarded to the network.
  routes.append(u.split('?')[0])
  headers={"Access-Control-Allow-Origin":"*"}
  if r.request.is_navigation_request() and u.startswith("https://www.twitch.tv/"):
   r.fulfill(status=200,content_type="text/html",body=html)
  elif ".m3u8" in u:
   r.fulfill(status=200,headers=headers,content_type="application/vnd.apple.mpegurl",body=(q/"fixture_hls"/"stream.m3u8").read_text())
  elif re.search(r"/s\d+\.ts(?:\?|$)",u):
   name=re.search(r"/(s\d+\.ts)(?:\?|$)",u).group(1)
   r.fulfill(status=200,headers=headers,content_type="video/mp2t",body=(q/"fixture_hls"/name).read_bytes())
  elif 'api.betterttv.net/3/cached/emotes/global' in u and not chat_stub_ready:
   held.append(r)
  elif "gql.twitch.tv" in u:
   r.fulfill(status=200,headers=headers,json={"data":{"user":{"id":"0"}}})
  elif u.startswith("https://"):
   r.fulfill(status=200,headers=headers,json=[])
  else: r.abort()
 c.route("**/*",route)
 sockets=[]
 if hasattr(c,"route_web_socket"):
  def ws(sock):
   sockets.append("connected")
   def msg(m):
    if isinstance(m,str) and "JOIN #" in m:
     channel=m.split("JOIN #",1)[1].strip().split()[0]
     sock.send(":tmi.twitch.tv 001 justinfan123 :Welcome\r\n")
     sock.send("@display-name=QAViewer;color=#ff9900;emotes=;badges= :qaviewer!qaviewer@qaviewer.tmi.twitch.tv PRIVMSG #"+channel+" :Synthetic chat test\r\n")
   sock.on_message(msg)
  c.route_web_socket(re.compile(r"wss://irc-ws\.chat\.twitch\.tv.*"),ws)
 t=c.new_page()
 err=[]
 t.on("pageerror",lambda e:err.append(str(e)))
 t.on("console",lambda m:log("BROWSER_ERROR",m.text[:250]) if m.type=="error" else None)
 t.goto("https://www.twitch.tv/qa_primary")
 t.bring_to_front()
 # Hold the initial emote fetch until an offline-only fake WebSocket is
 # installed in this extension's own test tab isolated world.
 for i in range(50):
  if held: break
  t.wait_for_timeout(100)
 assert held, "Failed to intercept the initial emote fetch"
 pg.evaluate(r"""async()=>{
   const tabs=await chrome.tabs.query({url:'https://www.twitch.tv/qa_primary'});
   if(tabs.length!==1) throw Error('Unexpected fixture tab count');
   await chrome.scripting.executeScript({target:{tabId:tabs[0].id},func:()=>{
     globalThis.WebSocket=class {
       static OPEN=1; static CLOSED=3;
       constructor(url){this.url=url;this.readyState=1;setTimeout(()=>this.onopen?.(),0)}
       send(line){
         if(line.startsWith('JOIN #')){
           const ch=line.slice(6).trim();
           setTimeout(()=>this.onmessage?.({data:
             '@display-name=QAViewer;color=#FF9900;emotes=;badges=moderator/1 :qaviewer!qaviewer@qaviewer.tmi.twitch.tv PRIVMSG #'+ch+' :Synthetic chat test QAEmote <i data-qa-unsafe=yes>literal</i>\r\n'+
             '@display-name=QuoteTester;color=invalid;emotes=25:0-2;badges= :quotetester!q@q.tmi.twitch.tv PRIVMSG #'+ch+' :"Q" native emote\r\n'
           }),10)
         }
       }
       close(){this.readyState=3;this.onclose?.()}
     };
   }});
 }""")
 chat_stub_ready=True
 for pending in held:
  pending.fulfill(status=200,headers={"Access-Control-Allow-Origin":"*"},json=[{"id":"qa_only","code":"QAEmote","imageType":"png"}])
 t.get_by_text("Synthetic chat test",exact=False).wait_for(state="attached")
 rows=t.locator(".irc-chat-msg")
 assert rows.count()>=2
 assert rows.first.locator(".irc-chat-username").get_attribute("data-login")=="qaviewer"
 assert rows.first.locator("img.irc-emote").count()==1
 assert t.locator("[data-qa-unsafe]").count()==0
 assert rows.first.locator(".irc-chat-text").text_content().find("<i data-qa-unsafe=yes>literal</i>")>=0
 assert rows.nth(1).locator("img.irc-emote").get_attribute("alt")=='"Q"'
 log("PASS_CHAT_RENDERING_EMOTES_AND_ATTRIBUTE_ESCAPING")
 host=t.locator("#kreo-twitch-player-host")
 vids=t.locator("#kreo-twitch-player-host video")
 host.wait_for()
 t.wait_for_function("document.querySelectorAll('#kreo-twitch-player-host video').length === 4")
 t.wait_for_timeout(3000) # spans native-video cleanup ticks, detects original bug
 assert vids.count()==4 and host.get_attribute("data-stream-count")=="4"
 assert pg.evaluate("async()=> (await chrome.storage.sync.get('isEnabled')).isEnabled") is True
 log("PASS_STABLE_FOUR_TILE_GRID",vids.evaluate_all("(els)=>els.map(v=>({width:v.clientWidth,height:v.clientHeight,ready:v.readyState,paused:v.paused,time:v.currentTime,muted:v.muted}))"))
 log("SYNTHETIC_TOKEN_CALLS",w.evaluate("globalThis.qaTokens"),"ROUTES",sorted(set(routes)))
 t.locator("body").evaluate("(e)=>{e.tabIndex=-1;e.focus()}")
 for k in range(1,5):
  t.keyboard.press(str(k)); t.wait_for_timeout(150)
  muted=vids.evaluate_all("(els)=>els.map(v=>v.muted)")
  log("KEY",k,"MUTED",muted)
  assert muted == [i != k-1 for i in range(4)],(k,muted)
 t.wait_for_timeout(1500)
 muted=vids.evaluate_all("(els)=>els.map(v=>v.muted)")
 assert muted==[True,True,True,False],muted
 log("PASS_AUDIO_FOCUS_AFTER_NATIVE_CLEANUP",muted)
 t.locator(".multi-stream-cell").last.locator(".multi-stream-close").evaluate("(e)=>e.click()")
 assert vids.count()==3
 assert vids.evaluate_all("(els)=>els.map(v=>v.muted)")==[False,True,True]
 log("PASS_REMOVE_FOCUSED_TILE")
 t.evaluate("history.pushState({},'', '/qa_other')")
 t.wait_for_timeout(2500)
 assert pg.evaluate("async()=> (await chrome.storage.sync.get('isEnabled')).isEnabled") is True
 assert t.locator("#kreo-twitch-player-host").count()==1
 log("PASS_CHANNEL_RENAVIGATION")
 for i in range(2):
  t.locator(".multi-stream-cell").last.locator(".multi-stream-close").evaluate("(e)=>e.click()")
 t.get_by_text("Synthetic chat test",exact=False).first.wait_for(state="visible")
 log("PASS_CHAT_VISIBLE_IN_SINGLE_STREAM",t.locator("[role=log]").count())
 log("VIDEO_FINAL",t.locator("#kreo-twitch-player-host video").evaluate_all("(els)=>els.map(v=>({ready:v.readyState,paused:v.paused,time:v.currentTime,muted:v.muted}))"))
 log("PAGE_ERRORS",err)
 t.screenshot(path=str(q/"release-2.0.1-smoke.png"),timeout=10000)
 c.close()
 log("SMOKE_PASS")
