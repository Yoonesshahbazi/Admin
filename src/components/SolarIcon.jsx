import HomeLinear from '../assets/icons/home-2-linear.svg?react';
import HomeBold from '../assets/icons/home-2-bold.svg?react';
import WidgetLinear from '../assets/icons/widget-2-linear.svg?react';
import WidgetBold from '../assets/icons/widget-2-bold.svg?react';
import GamepadLinear from '../assets/icons/gamepad-linear.svg?react';
import GamepadBold from '../assets/icons/gamepad-bold.svg?react';
import RefreshLinear from '../assets/icons/refresh-linear.svg?react';
import RefreshBold from '../assets/icons/refresh-bold.svg?react';
import UserLinear from '../assets/icons/user-linear.svg?react';
import UserBold from '../assets/icons/user-bold.svg?react';
import ShopLinear from '../assets/icons/shop-linear.svg?react';
import ShopBold from '../assets/icons/shop-bold.svg?react';
import StarLinear from '../assets/icons/star-linear.svg?react';
import StarBold from '../assets/icons/star-bold.svg?react';
import CursorLinear from '../assets/icons/cursor-linear.svg?react';
import CursorBold from '../assets/icons/cursor-bold.svg?react';
import InfoLinear from '../assets/icons/info-circle-linear.svg?react';
import InfoBold from '../assets/icons/info-circle-bold.svg?react';
import HeartLinear from '../assets/icons/heart-linear.svg?react';
import HeartBold from '../assets/icons/heart-bold.svg?react';
import TagLinear from '../assets/icons/tag-price-linear.svg?react';
import TagBold from '../assets/icons/tag-price-bold.svg?react';
import LogoutLinear from '../assets/icons/logout-2-linear.svg?react';
import LogoutBold from '../assets/icons/logout-2-bold.svg?react';
import NotebookLinear from '../assets/icons/notebook-linear.svg?react';
import NotebookBold from '../assets/icons/notebook-bold.svg?react';
import CloseLinear from '../assets/icons/close-circle-linear.svg?react';
import CloseBold from '../assets/icons/close-circle-bold.svg?react';
import CheckLinear from '../assets/icons/check-circle-linear.svg?react';
import CheckBold from '../assets/icons/check-circle-bold.svg?react';
import HeadsetLinear from '../assets/icons/headphones-round-linear.svg?react';
import HeadsetBold from '../assets/icons/headphones-round-bold.svg?react';

const ICONS = {
  home: { linear: HomeLinear, bold: HomeBold },
  dashboard: { linear: WidgetLinear, bold: WidgetBold },
  games: { linear: GamepadLinear, bold: GamepadBold },
  sync: { linear: RefreshLinear, bold: RefreshBold },
  user: { linear: UserLinear, bold: UserBold },
  shop: { linear: ShopLinear, bold: ShopBold },
  star: { linear: StarLinear, bold: StarBold },
  cursor: { linear: CursorLinear, bold: CursorBold },
  about: { linear: InfoLinear, bold: InfoBold },
  info: { linear: InfoLinear, bold: InfoBold },
  reviews: { linear: HeartLinear, bold: HeartBold },
  prices: { linear: TagLinear, bold: TagBold },
  logout: { linear: LogoutLinear, bold: LogoutBold },
  blog: { linear: NotebookLinear, bold: NotebookBold },
  close: { linear: CloseLinear, bold: CloseBold },
  check: { linear: CheckLinear, bold: CheckBold },
  headset: { linear: HeadsetLinear, bold: HeadsetBold },
};

/**
 * Solar icon wrapper — SVGs in src/assets/icons
 */
export default function SolarIcon({ name, active = false, size = 20, className = '' }) {
  const set = ICONS[name];
  if (!set) return null;
  const Cmp = active ? set.bold : set.linear;
  return (
    <Cmp
      className={`solar-icon ${className}`}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    />
  );
}
