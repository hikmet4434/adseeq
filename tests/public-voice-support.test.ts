import assert from "node:assert/strict";
import test from "node:test";
import { isGuestLanding, landingCsp, permissionPolicy, supportSnippet } from "../src/lib/public-voice-support";

test("only the anonymous AdSeeQ marketing document includes native Sesyaz", () => {
  const data = { host: "adseeq.com", pathname: "/", method: "GET", signedIn: false, headers: new Headers() };
  assert.equal(isGuestLanding(data), true);
  for (const pathname of ["/register", "/login", "/pricing", "/dashboard", "/api/auth/login"]) {
    assert.equal(isGuestLanding({...data, pathname}), false);
  }
  assert.equal(isGuestLanding({...data, signedIn:true}), false);
  assert.equal(isGuestLanding({...data, host:"other.invalid"}), false);
  assert.equal(isGuestLanding({...data, method:"POST"}), false);
  assert.equal(isGuestLanding({...data, headers:new Headers({"Sec-Fetch-Dest":"empty","Accept":"text/x-component"})}), false);
  assert.match(landingCsp, /https:\/\/sesyaz\.com\/voice-bot\.js/);
  assert.match(permissionPolicy, /microphone=\(self "https:\/\/sesyaz\.com"\)/);
  assert.ok(supportSnippet.indexOf("VoiceBotConfig") < supportSnippet.indexOf("voice-bot.js"));
});
