import type {Entry} from './catalog'

// The circuit traces and package are drawn locally, including in offline builds.
export function Chip({app}:{app:Entry}){
 const Symbol=app[4]
 return <svg className="chip" viewBox="0 0 560 280" aria-hidden="true">
  <defs>
   <linearGradient id="rim"><stop stopColor="#135758"/><stop offset=".49" stopColor="#46dac2"/><stop offset=".52" stopColor="#158e83"/><stop offset="1" stopColor="#07444b"/></linearGradient>
   <linearGradient id="surface" x2="1" y2="1"><stop stopColor="#379989"/><stop offset=".55" stopColor="#0b514e"/><stop offset="1" stopColor="#052d33"/></linearGradient>
   <pattern id="dots" width="32" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#85ffe2" opacity=".3"/></pattern>
   <path id="plate" d="M-116 -5 L-10 -64 Q0 -70 10 -64 L116 -5 Q125 0 116 6 L10 65 Q0 71 -10 65 L-116 6 Q-125 0 -116 -5Z"/>
  </defs>
  <rect width="560" height="280" fill="url(#dots)"/>
  <g transform="translate(302 158)">
   {[1,-1].flatMap(x=>[1,-1].map(y=><g key={x+','+y} transform={`scale(${x} ${y})`}>
    {[0,1,2,3,4,5].map(i=><g key={i} transform={`translate(${i*18} ${-i*10})`}>
     <path d={`M10 58 l${54+i%3*18} ${30+i%3*10} h${36+i*5} l176 99`} stroke="#62f4cd" strokeOpacity={i===2?.65:.27} fill="none"/>
     <circle cx={100+i%3*18+i*5} cy={88+i%3*10} r="2.7" fill="#10464a" stroke="#74efd6"/>
    </g>)}
   </g>))}
   {[29,8,-13,-34].map((y,i)=><g key={y} transform={`translate(0 ${y})`}>
    <path d="M-121 0v10q0 3 6 6l105 59q10 6 20 0l105-59q6-3 6-6V0" fill="url(#rim)"/>
    <use href="#plate" fill="url(#surface)" stroke={i===3?'#c4fff2':'#60ddc1'} strokeWidth="1.6"/>
    <use href="#plate" transform="scale(.91)" fill="none" stroke="#74eed3" opacity=".45"/>
   </g>)}
   <g transform="translate(0 -36) scale(1 .74) rotate(8)"><Symbol x={-51} y={-51} size={102} strokeWidth={1.6} color="#cefff0" fill={app[0]==='PowerToys'?'#6dffd7':'none'}/></g>
  </g>
 </svg>
}
