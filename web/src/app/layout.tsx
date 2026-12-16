import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Internettum - Gigs',
  description: "A list of all the gigs I've attended",
  icons: {
    icon: '/favicon.ico',
  },
};

/* Temporary: lets ?theme=gallery|mono|acid|poster be compared on the real site with real
   photos. Runs before paint so switching pages does not flash the previous scheme. */
const themeScript = `(function(){try{
var p=new URLSearchParams(location.search).get('theme');
if(p)sessionStorage.setItem('gig-theme',p);
var t=sessionStorage.getItem('gig-theme');
if(t)document.documentElement.dataset.theme=t;
}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-ground">{children}</body>
    </html>
  );
}
