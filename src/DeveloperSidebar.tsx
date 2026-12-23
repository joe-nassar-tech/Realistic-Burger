import { useState } from "react";
import {
  Github,
  Instagram,
  Globe,
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react";
const profiles = [
  {
    label: "Website · joenassar.info",
    url: "https://joenassar.info",
    Icon: Globe,
  },
  {
    label: "GitHub · joe-nassar-tech",
    url: "https://github.com/joe-nassar-tech",
    Icon: Github,
  },
  {
    label: "Instagram · joe.nassar.404",
    url: "https://www.instagram.com/joe.nassar.404/",
    Icon: Instagram,
  },
];
export default function DeveloperSidebar() {
  const [open, setOpen] = useState(true);
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;
  const label = open ? "Close developer sidebar" : "Open developer sidebar";
  return (
    <nav className="developer" aria-label="Developer" data-open={open}>
      <button
        title={label}
        aria-label={label}
        aria-expanded={open}
        aria-controls="profiles"
        onClick={() => setOpen(!open)}
      >
        <Toggle size={21} />
      </button>
      <div id="profiles" hidden={!open}>
        <strong>Joe Nassar</strong>
        {profiles.map(({ label, url, Icon }) => (
          <a
            key={url}
            href={url}
            title={label}
            aria-label={label}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon size={22} />
          </a>
        ))}
      </div>
    </nav>
  );
}
