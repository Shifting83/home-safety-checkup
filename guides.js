// Guides are keyed by the same stable IDs as the checkup cards.
export const guides = {
  updates: [
    {title:'iPhone', text:'Open Settings → General → Software Update. If an update appears, choose when to install it. On the same screen, tap Automatic Updates to review overnight installation.', label:'See Apple’s illustrated iPhone guide', url:'https://support.apple.com/en-us/118575'},
    {title:'Android', text:'Open Settings → System → Software updates and follow the prompt. If the menus look different, search Settings for “update.” Many phones install updates automatically. Google’s guide includes a Pixel video.', label:'See Google’s Android update guide', url:'https://support.google.com/android/answer/7680439?hl=en'}
  ],
  email: [
    {title:'Gmail', text:'Open your Google Account and look under Security & sign-in for 2-Step Verification. Keep your phone handy while you set it up.', label:'Set up Google two-step verification', url:'https://support.google.com/accounts/answer/185839?hl=en'},
    {title:'iCloud Mail', text:'On your iPhone, open Settings and tap your name. Under Sign-In & Security, review two-factor authentication and your trusted phone number.', label:'Protect your Apple Account', url:'https://support.apple.com/en-us/102660'}
  ],
  passwords: [
    {title:'iPhone', text:'Open Passwords and choose Security. Pick a reused password and change it on the account’s own website. Save the new sign-in when prompted.', label:'Review password warnings on iPhone', url:'https://support.apple.com/en-us/120758'},
    {title:'Chrome on Android', text:'Open Chrome settings and choose Google Password Manager. Run Password Checkup to find accounts that share a password.', label:'Use Google Password Manager in Chrome', url:'https://support.google.com/accounts/answer/95606?co=GENIE.Platform%3DAndroid&hl=en'}
  ],
  backup: [
    {title:'Windows File History', text:'Find the folder that held the file. Open its previous versions, pick a backup date, and use “Restore to…” to place a copy in a separate folder.', label:'Restore a file with File History', url:'https://support.microsoft.com/en-gb/windows/experience/backup-recovery/backup-and-restore-with-file-history'},
    {title:'Mac Time Machine', text:'Connect your backup and use Time Machine to find an older copy. If asked about an existing file, keep both copies. Open the recovered copy and check its contents.', label:'Find and restore a Time Machine backup', url:'https://support.apple.com/guide/mac-help/restore-files-mh11422/mac'}
  ],
  wifi: [
    {title:'Find your Wi-Fi security mode', text:'In your router app, open Wi-Fi settings and look for Security or Encryption. On Google Nest Wifi, the guide below shows where to find WPA3. Other brands may use different labels.', label:'Find the WPA3 setting on Nest Wifi', url:'https://support.google.com/googlehome/answer/6309220?hl=en'}
  ],
  router: [
    {title:'Find the router’s update screen', text:'In your router maker’s app, look for Firmware Update. On an ASUS router, use the illustrated guide below. If your internet provider supplied the router, look up your model in its support app first.', label:'Check firmware in the ASUS Router app', url:'https://www.asus.com/support/faq/1045788/'}
  ],
  guests: [
    {title:'Set up a guest network', text:'Find Guest Network in your router app and choose a separate name and password. On Nest Wifi, leave the shared devices list empty if guests only need internet access.', label:'Set up Guest Wi-Fi on Nest Wifi', url:'https://support.google.com/googlehome/answer/6327302?hl=en'}
  ],
  devices: [
    {title:'Identify one device first', text:'Open the device list in your router app. Start with your own phone. Compare the Wi-Fi address shown in its network settings with the entry in the list, then give that entry a recognizable name if your app allows it.', label:'Find connected devices on Nest Wifi', url:'https://support.google.com/googlehome/answer/6263633?hl=en'}
  ],
  connection: [
    {title:'Read the two results', text:'Select View connection results on this card. Page protection shows how you reached this site. Site reachability tells you whether this site answered a fresh request. In Chrome, select the icon beside the web address to inspect the connection yourself.', label:'See Chrome’s connection symbols', url:'https://support.google.com/chrome/answer/95617?hl=en'}
  ],
  sharing: [
    {title:'Review remote management', text:'Look for Remote Management or Web Access from WAN in your router’s administration settings. WAN means the internet side of the router. Use the guide to locate the switch and read its current setting. Leave it off if you have no reason to enable it.', label:'Locate the remote-access setting on ASUS routers', url:'https://www.asus.com/support/faq/1000926/'}
  ],
  support: [
    {title:'Look up your exact model', text:'Read the model and hardware version on the device label. For NETGEAR, enter those details in its support lookup. For another brand, search its official support site for your model and “end of support.”', label:'Look up a NETGEAR model’s support status', url:'https://www.netgear.com/about/eos/'}
  ],
  recovery: [
    {title:'Google Account', text:'While you still have your phone, open your two-step verification settings and find Backup codes. Put a copy somewhere you could reach if the phone were lost.', label:'Create and store Google backup codes', url:'https://support.google.com/accounts/answer/1187538?hl=en'},
    {title:'Apple Account', text:'Choose a trusted person who could help you regain access. Apple’s guide explains how to invite them and what they can do during recovery.', label:'Set up an Apple recovery contact', url:'https://support.apple.com/en-us/102641'}
  ]
};
