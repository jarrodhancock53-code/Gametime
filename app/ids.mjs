// Runs after "cap sync". Puts your Firebase files in place if you added them to app/firebase/, and your real iPhone ad IDs when REAL_ADS=true.
import fs from 'fs';
const at = f => new URL(f, import.meta.url), copy = (a, b) => { if (fs.existsSync(at(a))) { fs.copyFileSync(at(a), at(b)); console.log('using', a); } else console.log('no', a, '(play stats stay on the phone)'); };
copy('firebase/google-services.json', 'android/app/google-services.json'); copy('firebase/GoogleService-Info.plist', 'ios/App/App/GoogleService-Info.plist');
if (process.env.REAL_ADS === 'true' && process.platform === 'darwin') {
  const { ios } = JSON.parse(fs.readFileSync(at('monetization.json'))); if (!ios.appId || !ios.rewardedId) throw new Error('REAL_ADS is on, but app/monetization.json has no iPhone IDs');
  const f = at('ios/App/App/Info.plist'); let s = fs.readFileSync(f, 'utf8'); for (const [k, v] of [['GADApplicationIdentifier', ios.appId], ['HolyRewardedId', ios.rewardedId]]) s = s.replace(new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*`), (_, a) => a + v);
  fs.writeFileSync(f, s); console.log('real iPhone ad IDs set');
}
