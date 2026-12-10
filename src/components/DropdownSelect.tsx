import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import './DropdownSelect.css';

type SelectOption<T extends string> = { value: T; label: string };

export default function DropdownSelect<T extends string>({ value, options, onChange, label, icon, className = '', selectedLabel, disabled = false }: {
    value: T; options: readonly SelectOption<T>[]; onChange: (value: T) => void; label: string;
    icon?: ReactNode; className?: string; selectedLabel?: string; disabled?: boolean;
}) {
    const listId = useId();
    const container = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const search = useRef({ text: '', time: 0 });
    const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(selectedIndex);

    useEffect(() => {
        if (!open) return;
        const dismiss = (event: PointerEvent) => {
            if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const option = document.getElementById(`${listId}-${activeIndex}`);
        const menu = document.getElementById(listId);
        if (!option || !menu) return;
        // Keep keyboard navigation visible within long lists without moving the page.
        if (option.offsetTop < menu.scrollTop) menu.scrollTop = option.offsetTop;
        else if (option.offsetTop + option.offsetHeight > menu.scrollTop + menu.clientHeight) {
            menu.scrollTop = option.offsetTop + option.offsetHeight - menu.clientHeight;
        }
    }, [open, activeIndex, listId]);

    const show = (index = selectedIndex) => {
        if (!options.length) return;
        setActiveIndex(index);
        setOpen(true);
    };
    const choose = (index: number) => {
        if (options[index]) onChange(options[index].value);
        setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                show(open ? (activeIndex + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length : selectedIndex);
                break;
            case 'Home':
            case 'End':
                event.preventDefault();
                show(event.key === 'Home' ? 0 : options.length - 1);
                break;
            case 'Enter':
            case ' ':
                event.preventDefault();
                if (open) choose(activeIndex); else show();
                break;
            case 'Escape':
                if (open) {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                }
                break;
            case 'Tab':
                if (open) choose(activeIndex);
                break;
            default: {
                if (event.key.length !== 1) return;
                const now = Date.now();
                const text = (now - search.current.time < 700 ? search.current.text : '') + event.key.toLowerCase();
                search.current = { text, time: now };
                // Repeated letters cycle through matches; a word searches the visible labels.
                const repeated = [...text].every(letter => letter === text[0]);
                const query = repeated ? text[0] : text;
                const start = (open ? activeIndex : selectedIndex) + (repeated ? 1 : 0);
                const index = options.map((_, offset) => (start + offset) % options.length)
                    .find(index => options[index].label.toLowerCase().startsWith(query)) ?? -1;
                if (index >= 0) { event.preventDefault(); show(index); }
            }
        }
    };

    return <div ref={container} className={`dropdown-select ${className}`.trim()}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
        <button ref={trigger} type="button" className="dropdown-select-trigger" role="combobox" aria-label={label}
            disabled={disabled || !options.length}
            aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
            aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
            onClick={() => { if (open) setOpen(false); else show(); }} onKeyDown={onKeyDown}>
            {icon && <span className="dropdown-select-icon" aria-hidden="true">{icon}</span>}
            <span className="dropdown-select-value">{selectedLabel ?? options.find(option => option.value === value)?.label ?? value}</span>
            <svg className="dropdown-select-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>
        </button>
        {open && <div id={listId} className="dropdown-select-menu" role="listbox" aria-label={label}>
            {options.map((option, index) => <div key={option.value} id={`${listId}-${index}`} className="dropdown-select-option"
                role="option" aria-selected={value === option.value} data-active={activeIndex === index}
                onPointerMove={() => setActiveIndex(index)} onPointerDown={event => event.preventDefault()}
                onClick={() => { choose(index); trigger.current?.focus(); }}>
                <span>{option.label}</span>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {value === option.value && <path d="m3 8 3 3 7-7"/>}
                </svg>
            </div>)}
        </div>}
    </div>;
}
