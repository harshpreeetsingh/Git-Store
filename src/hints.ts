export function failureHint(message:string){
 const text=message.toLowerCase()
 if(!text||text.startsWith('cancelled')||text.startsWith('installation finished')||text.startsWith('updated ')||text.startsWith('uninstalled '))return ''
 if(text.includes('winget unavailable')||text.includes('app installer'))
  return 'Install or repair App Installer from the Microsoft Store, then refresh the library.'
 if(text.includes('no package found')||text.includes('0x8a150014')||text.includes('no applicable installer'))
  return 'WinGet could not find a matching installer. Open the app details, confirm the package ID, or install from the GitHub release.'
 if(text.includes('hash'))
  return 'The downloaded installer did not match the expected hash. Retry later, or install from the GitHub release after checking the publisher.'
 if(text.includes('0x800704c7')||text.includes('cancelled by user'))
  return 'Windows cancelled the installer. Run the command again and accept the administrator prompt if Windows asks.'
 if(text.includes('refresh the library first')||text.includes('library changed'))
  return 'Refresh the library, then retry the install or update.'
 if(text.includes('winget 0x'))
  return 'Copy the install command from the app details and run it in Windows Terminal to see the full WinGet error.'
 return ''
}

export function installHelp(os:string){
 if(os==='Windows')return 'If WinGet fails, run winget --version. Install App Installer from the Microsoft Store if the command is missing, then retry.'
 if(os==='Mac')return 'If Homebrew fails, install it from https://brew.sh, confirm brew is on your PATH, then retry.'
 if(os==='Linux')return 'If Flatpak fails, add the Flathub remote with: flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo'
 return 'Open the project releases page and follow the publisher install instructions.'
}
