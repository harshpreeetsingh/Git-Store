import type {Entry} from './catalog'
import {AppIcon} from './AppProfile'

export function Chip({app}:{app:Entry}){
 return <div className="chip" aria-hidden="true"><AppIcon key={app[1]} app={app}/></div>
}
