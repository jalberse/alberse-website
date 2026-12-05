import React from 'react';

const LINKS: [string, string][] = [
  ["/", "Home"],
  ["/art", "Art"],
  ["/threed", "3D"],
  ["https://github.com/jalberse", "GitHub"],
  ["/light-transport", "Light Transport"],
  ["/addenda", "Addenda"],
];

// Each link carries its own trailing "|" (CSS ::after), so when the bar wraps on narrow screens
// a line never starts with a separator.
const Navbar: React.FC = () => {
  // TODO Blog?
  return (
    <nav className="navbar">
      {LINKS.map(([href, label]) => (
        <span key={href}>
          <a href={href}>{label}</a>
        </span>
      ))}
    </nav>
  );
};

export default Navbar;
