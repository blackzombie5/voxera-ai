import React, { forwardRef } from 'react';
import { clsx } from 'clsx';
import { X, ChevronDown, Search, Loader2, Eye, Edit, Trash2, Download, Upload, Plus, Filter, MoreHorizontal } from 'lucide-react';

// Button Component
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-voxera-navy disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary: 'bg-voxera-blue text-white hover:bg-voxera-blue/90 focus:ring-voxera-blue shadow-lg shadow-voxera-blue/25',
      secondary: 'bg-voxera-charcoal text-white border border-voxera-blue/30 hover:bg-voxera-blue/10 focus:ring-voxera-blue',
      outline: 'border-2 border-voxera-blue text-voxera-blue hover:bg-voxera-blue/10 focus:ring-voxera-blue',
      ghost: 'text-voxera-blue-light hover:bg-voxera-blue/10 focus:ring-voxera-blue',
      danger: 'bg-red-600 text-white hover:bg-red-600/90 focus:ring-red-500 shadow-lg shadow-red-500/25',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2',
    };

    return (
      <button
        ref={ref}
        className={clsx(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {!loading && leftIcon}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);
Button.displayName = 'Button';

// Input Component
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-voxera-blue-light mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-voxera-blue-light/50">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={clsx(
              'w-full bg-voxera-charcoal border rounded-lg text-white placeholder-voxera-blue-light/40 transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-voxera-blue/50 focus:border-transparent',
              leftIcon ? 'pl-10' : 'pl-4',
              rightIcon ? 'pr-10' : 'pr-4',
              'py-2.5',
              error ? 'border-red-500' : 'border-voxera-blue/30 hover:border-voxera-blue/50',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-voxera-blue-light/50">
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-red-400 flex items-center gap-1">
            <X className="w-3 h-3" />
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-voxera-blue-light/60">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

// Select Component
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, helperText, options, placeholder, id, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-voxera-blue-light mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={clsx(
              'w-full bg-voxera-charcoal border rounded-lg text-white appearance-none transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-voxera-blue/50 focus:border-transparent',
              'pl-4 pr-10 py-2.5',
              error ? 'border-red-500' : 'border-voxera-blue/30 hover:border-voxera-blue/50',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
            {...props}
          >
            {placeholder && <option value="" disabled>{placeholder}</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-voxera-blue-light/50 pointer-events-none w-4 h-4" />
        </div>
        {error && (
          <p id={`${selectId}-error`} className="mt-1.5 text-sm text-red-400">{error}</p>
        )}
        {helperText && !error && (
          <p id={`${selectId}-helper`} className="mt-1.5 text-sm text-voxera-blue-light/60">{helperText}</p>
        )}
      </div>
    );
  }
);
Select.displayName = 'Select';

// Textarea Component
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const textareaId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-voxera-blue-light mb-1.5">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={clsx(
            'w-full bg-voxera-charcoal border rounded-lg text-white placeholder-voxera-blue-light/40 transition-all duration-200 resize-y',
            'focus:outline-none focus:ring-2 focus:ring-voxera-blue/50 focus:border-transparent',
            'p-4',
            error ? 'border-red-500' : 'border-voxera-blue/30 hover:border-voxera-blue/50',
            className
          )}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
          {...props}
        />
        {error && (
          <p id={`${textareaId}-error`} className="mt-1.5 text-sm text-red-400">{error}</p>
        )}
        {helperText && !error && (
          <p id={`${textareaId}-helper`} className="mt-1.5 text-sm text-voxera-blue-light/60">{helperText}</p>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

// Card Component
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'strong';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', padding = 'md', children, ...props }, ref) => {
    const variants = {
      default: 'bg-voxera-charcoal border border-voxera-blue/20',
      glass: 'glass',
      strong: 'glass-strong',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    return (
      <div
        ref={ref}
        className={clsx('rounded-xl', variants[variant], paddings[padding], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('mb-4', className)} {...props}>
      {children}
    </div>
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => (
    <h3 ref={ref} className={clsx('text-lg font-semibold text-white', className)} {...props}>
      {children}
    </h3>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, children, ...props }, ref) => (
    <p ref={ref} className={clsx('text-sm text-voxera-blue-light/70 mt-1', className)} {...props}>
      {children}
    </p>
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx(className)} {...props}>
      {children}
    </div>
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('mt-4 pt-4 border-t border-voxera-blue/10 flex items-center gap-2', className)} {...props}>
      {children}
    </div>
  )
);
CardFooter.displayName = 'CardFooter';

// Badge Component
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'primary';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', dot, children, ...props }, ref) => {
    const variants = {
      default: 'bg-voxera-blue/20 text-voxera-blue-light border border-voxera-blue/30',
      success: 'bg-green-500/20 text-green-400 border border-green-500/30',
      warning: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
      danger: 'bg-red-500/20 text-red-400 border border-red-500/30',
      info: 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30',
      primary: 'bg-voxera-violet/20 text-voxera-violet-light border border-voxera-violet/30',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-1 text-xs',
    };

    return (
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center gap-1.5 font-medium rounded-full border',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {dot && <span className={clsx('w-1.5 h-1.5 rounded-full', variant === 'success' && 'bg-green-400', variant === 'warning' && 'bg-yellow-400', variant === 'danger' && 'bg-red-400', variant === 'info' && 'bg-cyan-400', variant === 'primary' && 'bg-voxera-violet-light', 'bg-voxera-blue-light')} />}
        {children}
      </span>
    );
  }
);
Badge.displayName = 'Badge';

// Table Components
export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  width?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  striped?: boolean;
  hoverable?: boolean;
}

export function Table<T>({ columns, data, keyExtractor, onRowClick, loading, emptyMessage = 'No data available', className, striped = true, hoverable = true }: TableProps<T>) {
  if (loading) {
    return (
      <div className="w-full overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-voxera-blue/20">
              {columns.map((col) => (
                <th key={col.key} className={clsx('px-4 py-3 text-left text-xs font-semibold text-voxera-blue-light uppercase tracking-wider', col.headerClassName)}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className={clsx('border-b border-voxera-blue/10', striped && i % 2 === 0 && 'bg-voxera-charcoal/50')}>
                {columns.map((col) => (
                  <td key={col.key} className={clsx('px-4 py-3 text-sm text-voxera-blue-light/80', col.className)}>
                    <div className="h-4 bg-voxera-blue/10 rounded animate-pulse w-3/4" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="w-full py-12 text-center">
        <p className="text-voxera-blue-light/60">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={clsx('w-full overflow-x-auto', className)}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-voxera-blue/20">
            {columns.map((col) => (
              <th
                key={col.key}
                className={clsx('px-4 py-3 text-left text-xs font-semibold text-voxera-blue-light uppercase tracking-wider', col.headerClassName)}
                style={{ width: col.width }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={keyExtractor(row)}
              className={clsx(
                'border-b border-voxera-blue/10 transition-colors',
                striped && rowIndex % 2 === 0 && 'bg-voxera-charcoal/50',
                hoverable && 'hover:bg-voxera-blue/5 cursor-pointer',
                onRowClick && 'cursor-pointer'
              )}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <td key={col.key} className={clsx('px-4 py-3 text-sm text-white', col.className)} style={{ width: col.width }}>
                  {col.render ? col.render(row, rowIndex) : String((row as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Modal Component
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
}

export function Modal({ isOpen, onClose, title, description, children, size = 'md', showCloseButton = true }: ModalProps) {
  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className={clsx(
          'w-full glass-strong rounded-2xl shadow-2xl animate-slide-up',
          sizes[size]
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={description ? 'modal-description' : undefined}
      >
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-6 border-b border-voxera-blue/20">
            <div>
              {title && (
                <h2 id="modal-title" className="text-xl font-semibold text-white">
                  {title}
                </h2>
              )}
              {description && (
                <p id="modal-description" className="mt-1 text-sm text-voxera-blue-light/70">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-voxera-blue-light/70 hover:text-white hover:bg-voxera-blue/10 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// Dropdown Menu Component
export interface DropdownItem {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  variant?: 'default' | 'danger';
  disabled?: boolean;
}

export interface DropdownMenuProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: 'left' | 'right';
}

export function DropdownMenu({ trigger, items, align = 'right' }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>
      {isOpen && (
        <div
          className={clsx(
            'absolute z-50 mt-1.5 glass-strong rounded-lg shadow-lg border border-voxera-blue/20 min-w-[160px] py-1 animate-fade-in',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {items.map((item, index) => (
            <button
              key={index}
              onClick={() => {
                item.onClick();
                setIsOpen(false);
              }}
              disabled={item.disabled}
              className={clsx(
                'w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors',
                item.variant === 'danger' ? 'text-red-400 hover:bg-red-500/10' : 'text-voxera-blue-light hover:bg-voxera-blue/10',
                item.disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {item.icon && <span className="w-4 h-4">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Pagination Component
export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showPageSize?: boolean;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({ currentPage, totalPages, onPageChange, showPageSize, pageSize, onPageSizeChange, pageSizeOptions = [10, 20, 50, 100] }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const visiblePages = pages.filter(
    (p) => p === 1 || p === totalPages || (p >= currentPage - 1 && p <= currentPage + 1)
  );

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-sm text-voxera-blue-light/70">
          Page {currentPage} of {totalPages}
        </span>
        {showPageSize && onPageSizeChange && (
          <Select
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            options={pageSizeOptions.map((s) => ({ value: String(s), label: String(s) }))}
            className="w-auto"
          />
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          <ChevronDown className="w-4 h-4 rotate-180" />
        </Button>
        {visiblePages.map((page, index) => {
          const prevPage = visiblePages[index - 1];
          const showEllipsis = prevPage && page - prevPage > 1;
          return (
            <React.Fragment key={page}>
              {showEllipsis && <span className="px-2 text-voxera-blue-light/50">...</span>}
              <Button
                variant={currentPage === page ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => onPageChange(page)}
                aria-current={currentPage === page ? 'page' : undefined}
                aria-label={`Page ${page}`}
              >
                {page}
              </Button>
            </React.Fragment>
          );
        })}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          <ChevronDown className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// Loading Spinner
export function Spinner({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return <Loader2 className={clsx(sizes[size], 'animate-spin text-voxera-blue', className)} />;
}

// Empty State
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {icon && <div className="w-16 h-16 text-voxera-blue-light/30 mb-4">{icon}</div>}
      <h3 className="text-lg font-medium text-white mb-1">{title}</h3>
      {description && <p className="text-voxera-blue-light/60 text-sm mb-4 max-w-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// Stat Card
export interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'increase' | 'decrease' | 'neutral';
  icon: React.ReactNode;
  iconColor?: string;
  trend?: { value: number; label: string }[];
}

export function StatCard({ title, value, change, changeType = 'neutral', icon, iconColor = 'voxera-blue', trend }: StatCardProps) {
  const changeColors = {
    increase: 'text-green-400',
    decrease: 'text-red-400',
    neutral: 'text-voxera-blue-light/60',
  };

  const iconColors = {
    'voxera-blue': 'bg-voxera-blue/20 text-voxera-blue',
    'voxera-violet': 'bg-voxera-violet/20 text-voxera-violet',
    green: 'bg-green-500/20 text-green-400',
    red: 'bg-red-500/20 text-red-400',
    yellow: 'bg-yellow-500/20 text-yellow-400',
    cyan: 'bg-cyan-500/20 text-cyan-400',
  };

  return (
    <Card variant="glass" padding="md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-voxera-blue-light">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {change && (
            <p className={clsx('text-sm mt-1 flex items-center gap-1', changeColors[changeType])}>
              {changeType === 'increase' && <span className="text-xs">↑</span>}
              {changeType === 'decrease' && <span className="text-xs">↓</span>}
              {change}
            </p>
          )}
        </div>
        <div className={clsx('p-3 rounded-xl', iconColors[iconColor as keyof typeof iconColors] || iconColors['voxera-blue'])}>
          {icon}
        </div>
      </div>
      {trend && trend.length > 0 && (
        <div className="mt-4 flex items-center gap-4 text-xs text-voxera-blue-light/70">
          {trend.map((t, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="font-medium text-white">{t.value}</span>
              <span>{t.label}</span>
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

// Tabs Component
export interface TabProps {
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: TabProps[];
  activeTab: string;
  onChange: (tab: string) => void;
  className?: string;
  variant?: 'default' | 'pills' | 'underline';
}

export function Tabs({ tabs, activeTab, onChange, className, variant = 'default' }: TabsProps) {
  const variants = {
    default: 'border-b border-voxera-blue/20',
    pills: '',
    underline: 'border-b border-voxera-blue/20',
  };

  const tabVariants = {
    default: 'px-4 py-3 text-sm font-medium border-b-2 transition-colors',
    pills: 'px-4 py-2 text-sm font-medium rounded-lg transition-colors',
    underline: 'px-4 py-3 text-sm font-medium border-b-2 transition-colors',
  };

  const activeStyles = {
    default: 'border-voxera-blue text-voxera-blue',
    pills: 'bg-voxera-blue/20 text-voxera-blue',
    underline: 'border-voxera-blue text-voxera-blue',
  };

  const inactiveStyles = {
    default: 'border-transparent text-voxera-blue-light/60 hover:text-voxera-blue-light hover:border-voxera-blue/30',
    pills: 'text-voxera-blue-light/60 hover:bg-voxera-blue/10 hover:text-voxera-blue-light',
    underline: 'border-transparent text-voxera-blue-light/60 hover:text-voxera-blue-light hover:border-voxera-blue/30',
  };

  return (
    <div className={clsx(variants[variant], className)} role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.label}
          role="tab"
          aria-selected={activeTab === tab.label}
          aria-controls={`${tab.label}-panel`}
          id={`${tab.label}-tab`}
          onClick={() => !tab.disabled && onChange(tab.label)}
          disabled={tab.disabled}
          className={clsx(
            tabVariants[variant],
            activeTab === tab.label ? activeStyles[variant] : inactiveStyles[variant],
            tab.disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {tab.icon && <span className="flex items-center gap-2">{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// Tooltip Component
export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}

export function Tooltip({ content, children, position = 'top', delay = 200 }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  let timeoutId: ReturnType<typeof setTimeout>;

  const show = () => {
    timeoutId = setTimeout(() => setIsVisible(true), delay);
  };
  const hide = () => {
    clearTimeout(timeoutId);
    setIsVisible(false);
  };

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrows = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-voxera-charcoal',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-voxera-charcoal',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-voxera-charcoal',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-voxera-charcoal',
  };

  return (
    <div className="relative inline-block" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {React.cloneElement(children as React.ReactElement, { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide })}
      {isVisible && (
        <div
          className={clsx(
            'absolute z-50 glass-strong px-3 py-1.5 rounded-lg text-xs text-white whitespace-nowrap shadow-lg animate-fade-in',
            positions[position]
          )}
          role="tooltip"
        >
          {content}
          <div className={clsx('absolute w-0 h-0 border-4 border-transparent', arrows[position])} />
        </div>
      )}
    </div>
  );
}

// Confirm Dialog
export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
}

export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel', variant = 'danger', loading }: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-voxera-blue-light/80 mb-6">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}

// File Upload Dropzone
export interface DropzoneProps {
  onFilesSelect: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSize?: number; // in MB
  className?: string;
}

export function Dropzone({ onFilesSelect, accept, multiple = false, maxSize = 10, className }: DropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      if (!multiple) files.splice(1);
      validateAndSelect(files);
    }
  };

  const handleClick = () => inputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      if (!multiple) files.splice(1);
      validateAndSelect(files);
      e.target.value = '';
    }
  };

  const validateAndSelect = (files: File[]) => {
    const validFiles = files.filter((file) => {
      if (maxSize && file.size > maxSize * 1024 * 1024) {
        alert(`File ${file.name} exceeds maximum size of ${maxSize}MB`);
        return false;
      }
      if (accept && !matchAccept(file, accept)) {
        alert(`File ${file.name} is not an accepted file type`);
        return false;
      }
      return true;
    });
    if (validFiles.length > 0) {
      onFilesSelect(validFiles);
    }
  };

  const matchAccept = (file: File, accept: string) => {
    const acceptTypes = accept.split(',').map((t) => t.trim());
    return acceptTypes.some((type) => {
      if (type.endsWith('/*')) {
        return file.type.startsWith(type.slice(0, -1));
      }
      return file.type === type || file.name.endsWith(type);
    });
  };

  return (
    <div
      ref={inputRef as any}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={handleClick}
      className={clsx(
        'relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer',
        isDragActive
          ? 'border-voxera-blue bg-voxera-blue/10'
          : 'border-voxera-blue/30 hover:border-voxera-blue/50 hover:bg-voxera-blue/5',
        className
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        aria-label="File upload"
      />
      <Upload className="w-12 h-12 mx-auto text-voxera-blue-light/50 mb-4" />
      <p className="text-white font-medium">Drag & drop files here, or click to browse</p>
      <p className="text-voxera-blue-light/60 text-sm mt-1">
        {accept ? `Accepted: ${accept}` : 'All file types accepted'}
        {maxSize && ` · Max size: ${maxSize}MB`}
        {multiple && ' · Multiple files allowed'}
      </p>
    </div>
  );
}

// Avatar Component
export interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'busy' | 'away';
  className?: string;
}

export function Avatar({ src, alt, name, size = 'md', status, className }: AvatarProps) {
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
  };

  const statusSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-4 h-4',
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getColorFromName = (name: string) => {
    const colors = [
      'bg-voxera-blue',
      'bg-voxera-violet',
      'bg-green-500',
      'bg-yellow-500',
      'bg-red-500',
      'bg-cyan-500',
      'bg-pink-500',
      'bg-indigo-500',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className={clsx('relative inline-flex', className)}>
      {src ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          className={clsx('rounded-full object-cover border-2 border-voxera-blue/20', sizes[size])}
        />
      ) : (
        <div
          className={clsx(
            'rounded-full flex items-center justify-center font-medium text-white border-2 border-voxera-blue/20',
            sizes[size],
            getColorFromName(name || 'User')
          )}
        >
          {name ? getInitials(name) : '?'}
        </div>
      )}
      {status && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 rounded-full border-2 border-voxera-navy',
            statusSizes[size],
            status === 'online' && 'bg-green-400',
            status === 'offline' && 'bg-voxera-blue-light/50',
            status === 'busy' && 'bg-red-400',
            status === 'away' && 'bg-yellow-400'
          )}
        />
      )}
    </div>
  );
}