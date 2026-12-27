import type {Entry} from './catalog'
import {logo} from './logos'

export function Chip({app}:{app:Entry}){
 return <div className="chip" aria-hidden="true"><img src={logo(app[1])} alt=""/></div>
}
