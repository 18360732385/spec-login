import { type UseFormRegister, type FieldValues, type Path } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

type Props<T extends FieldValues> = {
  register: UseFormRegister<T>;
  name: Path<T>;
  imageSrc: string;
  onImageClick: () => void;
  onRefreshClick: () => void;
  loading?: boolean;
  error?: string | null;
};

export function CaptchaField<T extends FieldValues>({
  register,
  name,
  imageSrc,
  onImageClick,
  onRefreshClick,
  loading,
  error,
}: Props<T>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={String(name)}>图形验证码</Label>
      <div className="flex flex-wrap items-end gap-3">
        {imageSrc ? (
          <button
            type="button"
            className="rounded border border-[hsl(var(--border))] p-1 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]"
            onClick={onImageClick}
            aria-label="点击刷新验证码"
          >
            <img src={imageSrc} alt="验证码" className="h-10 w-28 object-contain" />
          </button>
        ) : (
          <div className="flex h-10 w-28 items-center justify-center rounded border text-xs text-muted-foreground">
            {loading ? '加载中…' : '无图'}
          </div>
        )}
        <Button type="button" className="shrink-0 bg-zinc-600 hover:bg-zinc-700" onClick={onRefreshClick}>
          刷新
        </Button>
        <Input id={String(name)} className="max-w-[10rem]" autoComplete="off" {...register(name)} />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
