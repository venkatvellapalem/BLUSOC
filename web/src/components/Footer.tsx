import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-top">
          <div>
            <Link href="/" className="footer-brand">
              <Image src="/hawk.png" alt="" width={41} height={30} />
              <span>BLUSOC</span>
            </Link>
            <p>
              Open-source Wazuh rules and a DFIR-IRIS adapter
              <br />
              for small security teams.
            </p>
          </div>
          <nav aria-label="Footer navigation">
            <Link href="/pipeline">How it works</Link>
            <Link href="/workbench">Incident walkthrough</Link>
            <Link href="/fatigue-lab">Fatigue lab</Link>
            <Link href="/tech-stack">Tools</Link>
            <Link href="/deploy">Deploy</Link>
          </nav>
          <div className="footer-source">
            <a href="https://github.com/venkatvellapalem/BLUSOC" target="_blank" rel="noreferrer">
              View on GitHub <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/venkatvellapalem/BLUSOC/blob/main/deployment/README.md"
              target="_blank"
              rel="noreferrer"
            >
              Full install guide <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>Open source under the MIT license.</p>
          <p>The events shown on this site are made up.</p>
        </div>
      </div>
    </footer>
  );
}
