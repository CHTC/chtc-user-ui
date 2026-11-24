"use client";

import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  Autocomplete,
  autocompleteClasses,
  TextField,
  type SxProps,
  type Theme,
} from "@mui/material";

/** Height of every option. Fixed, so a row's position is arithmetic. */
const ROW_HEIGHT = 48;
/** Rows mounted above and below the visible window, so a fast scroll has no gap. */
const OVERSCAN = 8;
/** Tallest the open list gets. */
const MAX_LIST_HEIGHT = 420;

/**
 * The option the keyboard last moved to. Autocomplete only scrolls to and
 * highlights an option whose element is mounted, which a windowed list does
 * not guarantee, so the listbox scrolls to it and renderOption marks it.
 */
const HighlightContext = createContext<{ id: string | null; fromKeyboard: boolean }>({
  id: null,
  fromKeyboard: false,
});

/**
 * Autocomplete's listbox, windowed: of the option elements Autocomplete hands
 * it, only those in view (plus a few either side) are mounted, with spacers
 * standing in for the rest so the scrollbar is the full list's.
 */
const VirtualListbox = forwardRef<HTMLUListElement, HTMLAttributes<HTMLElement>>(
  function VirtualListbox({ children, onScroll, style, ...props }, ref) {
    const items = Children.toArray(children);
    const listRef = useRef<HTMLUListElement>(null);
    useImperativeHandle(ref, () => listRef.current as HTMLUListElement);
    const [scrollTop, setScrollTop] = useState(0);
    const highlight = useContext(HighlightContext);

    const height = Math.min(MAX_LIST_HEIGHT, items.length * ROW_HEIGHT);
    const visible = Math.ceil(height / ROW_HEIGHT);

    // Keep the keyboard's option in view; it may not be mounted to scroll to.
    useEffect(() => {
      const list = listRef.current;
      if (!list || !highlight.fromKeyboard || highlight.id === null) return;
      const index = items.findIndex((item) => isValidElement(item) && item.key === `.$${highlight.id}`);
      if (index < 0) return;
      const top = index * ROW_HEIGHT;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (top + ROW_HEIGHT > list.scrollTop + height) list.scrollTop = top + ROW_HEIGHT - height;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- items is a fresh array every render
    }, [highlight, height]);

    const first = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
    const end = Math.min(items.length, first + visible + OVERSCAN * 2);

    return (
      <ul
        {...props}
        ref={listRef}
        style={{ ...style, maxHeight: "none", height, overflowY: "auto", padding: 0 }}
        onScroll={(event) => {
          setScrollTop(event.currentTarget.scrollTop);
          onScroll?.(event);
        }}
      >
        {first > 0 && <li aria-hidden style={{ height: first * ROW_HEIGHT }} />}
        {items.slice(first, end)}
        {end < items.length && <li aria-hidden style={{ height: (items.length - end) * ROW_HEIGHT }} />}
      </ul>
    );
  },
);

interface VirtualSelectProps {
  id: string;
  value: string;
  /** Every option's value, in display order. */
  values: string[];
  onChange: (value: string) => void;
  /** A row in the open list. Must fit in ROW_HEIGHT. */
  renderOption: (value: string) => ReactNode;
  /** Plain text for an option: shown in the closed input and matched when typing. */
  getLabel: (value: string) => string;
  sx?: SxProps<Theme>;
}

/**
 * A searchable picker whose open list is windowed.
 *
 * A Select mounts a row for every option the moment it opens. A user who
 * submits one job per cluster has thousands of clusters, and mounting a
 * two-line row for each of them stalls the page. Autocomplete with a windowed
 * listbox mounts only what is on screen, and typing narrows the list.
 */
export default function VirtualSelect({
  id,
  value,
  values,
  onChange,
  renderOption,
  getLabel,
  sx,
}: VirtualSelectProps) {
  const [highlight, setHighlight] = useState<{ id: string | null; fromKeyboard: boolean }>({
    id: null,
    fromKeyboard: false,
  });

  return (
    <HighlightContext.Provider value={highlight}>
      <Autocomplete
        id={id}
        size="small"
        value={value}
        options={values}
        disableClearable
        autoHighlight
        getOptionLabel={getLabel}
        onChange={(_, next) => {
          if (next !== null && next !== value) onChange(next);
        }}
        onHighlightChange={(_, option, reason) =>
          setHighlight({ id: option, fromKeyboard: reason === "keyboard" })
        }
        slots={{ listbox: VirtualListbox }}
        // MUI styles its options from its own listbox, which VirtualListbox
        // replaces; these are those rules, moved up to the paper around it.
        slotProps={{
          paper: {
            sx: (theme) => ({
              [`& .${autocompleteClasses.option}`]: {
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                boxSizing: "border-box",
                cursor: "pointer",
                outline: 0,
                px: 2,
                py: 0.75,
                [`&.${autocompleteClasses.focused}`]: {
                  backgroundColor: theme.palette.action.hover,
                },
                '&[aria-selected="true"]': {
                  backgroundColor: theme.alpha(
                    theme.palette.primary.main,
                    theme.palette.action.selectedOpacity,
                  ),
                  [`&.${autocompleteClasses.focused}`]: {
                    backgroundColor: theme.alpha(
                      theme.palette.primary.main,
                      theme.palette.action.selectedOpacity + theme.palette.action.hoverOpacity,
                    ),
                  },
                },
              },
            }),
          },
        }}
        renderOption={({ key: _key, className, ...props }, option) => (
          <li
            key={option}
            {...props}
            // Autocomplete marks the highlighted option on the DOM element,
            // which may not exist yet in a windowed list; mark it here too.
            className={option === highlight.id ? `${className ?? ""} Mui-focused` : className}
            style={{ height: ROW_HEIGHT, minHeight: ROW_HEIGHT, overflow: "hidden" }}
          >
            {renderOption(option)}
          </li>
        )}
        renderInput={(params) => <TextField {...params} />}
        sx={sx}
      />
    </HighlightContext.Provider>
  );
}
