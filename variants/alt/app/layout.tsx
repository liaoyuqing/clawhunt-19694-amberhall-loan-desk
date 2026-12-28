import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AMBERHALL 馆藏外借联审台',
  description: '琥珀自然史馆馆藏外借多标本联审台（虚构演练环境）',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <header className="topbar">
          <a href="/" className="brand">AMBERHALL 馆藏外借联审台</a>
          <nav aria-label="主导航">
            <a href="/loans">借展单</a>
            <a href="/specimens">馆藏检索</a>
            <a href="/export/loans.csv">CSV 导出</a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="footer">虚构演练数据 · AMBERHALL Natural History Museum（虚构机构）</footer>
      </body>
    </html>
  );
}
