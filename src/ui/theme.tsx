import React from 'react';
import {createTheme, MantineProvider, Paper, Button, SegmentedControl, type MantineColorsTuple} from '@mantine/core';
import '@mantine/core/styles/baseline.css';
import '@mantine/core/styles/global.css';
import '@mantine/core/styles/default-css-variables.css';
import '@mantine/core/styles/UnstyledButton.css';
import '@mantine/core/styles/Paper.css';
import '@mantine/core/styles/Loader.css';
import '@mantine/core/styles/Button.css';
import '@mantine/core/styles/Input.css';
import '@mantine/core/styles/Badge.css';
import '@mantine/core/styles/FloatingIndicator.css';
import '@mantine/core/styles/SegmentedControl.css';
import {accent, type Preferences} from '../model';

function blend(hex:string,target:number,amount:number) {
  const n=parseInt(hex.slice(1),16);
  return '#'+[16,8,0].map(shift=>Math.round(((n>>shift)&255)*(1-amount)+target*amount).toString(16).padStart(2,'0')).join('');
}
export function makeTheme(pref:Preferences){
  const color=accent(pref);
  const shades=[.88,.72,.55,.38,.2,0].map(n=>blend(color,255,n)).concat([.12,.24,.36,.48].map(n=>blend(color,0,n))) as unknown as MantineColorsTuple;
  return createTheme({fontFamily:'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',primaryColor:'team',primaryShade:{light:7,dark:5},colors:{team:shades,dark:['#e8ecf1','#c5cbd4','#a3aab4','#838d9a','#404854','#303741','#242a32','#1b2028','#14191f','#0d1117']},defaultRadius:3,autoContrast:true,components:{Button:Button.extend({defaultProps:{radius:3,size:'sm'}}),Paper:Paper.extend({defaultProps:{radius:2,withBorder:true}}),SegmentedControl:SegmentedControl.extend({defaultProps:{radius:3,size:'sm'}})}});
}
export function DesignProvider({pref,children}:{pref:Preferences;children:React.ReactNode}){
  const theme=React.useMemo(()=>makeTheme(pref),[pref.theme]);
  return <MantineProvider theme={theme} forceColorScheme="dark">{children}</MantineProvider>;
}
export function Panel({className='',children,...props}:React.ComponentPropsWithoutRef<'section'>){
  return <Paper component="section" className={className} {...props}>{children}</Paper>;
}
export function ChoiceTabs<T extends string>({value,onChange,options,label}:{value:T;onChange:(value:T)=>void;options:{value:T;label:string}[];label:string}){
  return <SegmentedControl className="choice-tabs" aria-label={label} value={value} onChange={v=>onChange(v as T)} data={options} color="team"/>;
}

/** Shared section title, aligned actions and factual metric cells. */
export function SectionHeader({title,action,meta}:{title:string;action?:React.ReactNode;meta?:React.ReactNode}){
 return <div className="panel-title"><div className="section-heading"><h2>{title}</h2>{meta&&<small>{meta}</small>}</div>{action&&<div className="section-action">{action}</div>}</div>;
}
export function Metric({label,children}:{label:string;children:React.ReactNode}){
 return <div className="metric"><small>{label}</small><strong>{children}</strong></div>;
}
export function EmptyState({children,detail}:{children:React.ReactNode;detail?:React.ReactNode}){
 return <div className="empty"><strong>{children}</strong>{detail&&<small>{detail}</small>}</div>;
}
