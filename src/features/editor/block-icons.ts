import {
  faAlignLeft,
  faAt,
  faCalendarDays,
  faCircleDot,
  faFileCirclePlus,
  faHashtag,
  faHeading,
  faParagraph,
  faSquareCaretDown,
  faSquareCheck,
  faStar,
  faTextWidth,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import type { BlockType } from "@/lib/forms/schema";

export const BLOCK_ICON: Record<BlockType, IconDefinition> = {
  short_text: faTextWidth,
  long_text: faAlignLeft,
  email: faAt,
  number: faHashtag,
  date: faCalendarDays,
  rating: faStar,
  single_choice: faCircleDot,
  multi_choice: faSquareCheck,
  dropdown: faSquareCaretDown,
  heading: faHeading,
  paragraph: faParagraph,
  page_break: faFileCirclePlus,
};
