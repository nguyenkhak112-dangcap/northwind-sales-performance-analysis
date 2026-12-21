import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'Northwind Traders | Sales Performance',description:'Synthetic extended Northwind sales analytics portfolio'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
