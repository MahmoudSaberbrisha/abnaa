import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Search, X, ChevronDown, Landmark } from "lucide-react"
import { chartOfAccounts, accountTypeLabels, type ChartAccount } from "@/data/chartOfAccounts"

interface Props {
  value: string
  onChange: (code: string) => void
  placeholder?: string
  filterType?: ChartAccount["type"] | ChartAccount["type"][]
  label?: string
}

export function AccountLookup({ value, onChange, placeholder = "اختر حساب...", filterType, label }: Props) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const types = filterType
    ? Array.isArray(filterType) ? filterType : [filterType]
    : undefined

  const filtered = chartOfAccounts.filter(a => {
    if (types && !types.includes(a.type)) return false
    if (!search) return true
    const q = search.toLowerCase()
    return a.code.toLowerCase().includes(q) || a.name.includes(search)
  })

  const selectedAccount = chartOfAccounts.find(a => a.code === value)

  useEffect(() => {
    if (open) {
      setSearch("")
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal h-9 px-3"
        >
          {selectedAccount ? (
            <span className="flex items-center gap-2 truncate">
              <span className="font-mono text-xs text-muted-foreground">{selectedAccount.code}</span>
              <span className="truncate">{selectedAccount.name}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <div className="flex items-center gap-1 flex-shrink-0">
            {value && (
              <X
                className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground"
                onClick={e => { e.stopPropagation(); onChange(""); }}
              />
            )}
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[340px] p-0" align="start">
        <div className="p-2 border-b border-border">
          <div className="relative">
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالكود أو الاسم..."
              className="h-8 pr-8 text-sm"
            />
          </div>
        </div>

        <ScrollArea className="h-[260px]">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              <Landmark className="h-8 w-8 mx-auto mb-2 opacity-30" />
              لا توجد حسابات مطابقة
            </div>
          ) : (
            <div className="p-1">
              {filtered.map(account => {
                const isSelected = account.code === value
                const indent = account.parentCode ? "pr-6" : "pr-2"
                return (
                  <button
                    key={account.code}
                    onClick={() => { onChange(account.code); setOpen(false) }}
                    className={`w-full flex items-center gap-2 py-2 px-2 rounded-md text-sm transition-colors text-right ${indent} ${
                      isSelected
                        ? "bg-primary/10 text-primary font-medium"
                        : "hover:bg-muted/60"
                    }`}
                  >
                    <span className="font-mono text-xs text-muted-foreground w-14 flex-shrink-0 text-left">{account.code}</span>
                    <span className="flex-1 truncate">{account.name}</span>
                    <Badge variant="outline" className="text-[9px] px-1 flex-shrink-0">
                      {accountTypeLabels[account.type]}
                    </Badge>
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
