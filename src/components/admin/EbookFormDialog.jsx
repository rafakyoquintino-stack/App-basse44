import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";

const TONES = ["ink", "wine", "forest", "sand", "indigo", "ember"];

const empty = {
  title: "",
  author: "",
  category: "",
  description: "",
  price: "",
  pages: "",
  status: "published",
  cover_tone: "ink",
};

export default function EbookFormDialog({ open, onOpenChange, ebook, onSaved }) {
  const [form, setForm] = useState(empty);
  const [coverFile, setCoverFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setCoverFile(null);
    setPdfFile(null);
    setError(null);
    setForm(
      ebook
        ? {
            title: ebook.title || "",
            author: ebook.author || "",
            category: ebook.category || "",
            description: ebook.description || "",
            price: ((Number(ebook.price_cents) || 0) / 100).toFixed(2).replace(".", ","),
            pages: ebook.pages ? String(ebook.pages) : "",
            status: ebook.status || "published",
            cover_tone: ebook.cover_tone || "ink",
          }
        : empty
    );
  }, [open, ebook]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.author.trim()) {
      setError("Título e autor são obrigatórios.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price_cents: Math.round((parseFloat(form.price.replace(",", ".")) || 0) * 100),
        pages: Number(form.pages) || 0,
        status: form.status,
        cover_tone: form.cover_tone,
      };
      if (coverFile) {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: coverFile });
        payload.cover_url = file_url;
      }

      const saved = ebook
        ? await base44.entities.Ebook.update(ebook.id, payload)
        : await base44.entities.Ebook.create(payload);

      if (pdfFile) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: pdfFile });
        const existing = await base44.entities.EbookFile.filter({ ebook_id: saved.id }, { limit: 1 });
        if (existing.items?.length) {
          await base44.entities.EbookFile.update(existing.items[0].id, {
            file_uri,
            file_name: pdfFile.name,
          });
        } else {
          await base44.entities.EbookFile.create({
            ebook_id: saved.id,
            file_uri,
            file_name: pdfFile.name,
          });
        }
      }

      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-[20px]">
            {ebook ? "Editar e-book" : "Novo e-book"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Título</Label>
            <Input id="title" value={form.title} onChange={set("title")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="author">Autor</Label>
              <Input id="author" value={form.author} onChange={set("author")} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Categoria</Label>
              <Input id="category" value={form.category} onChange={set("category")} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price">Preço (R$)</Label>
              <Input id="price" inputMode="decimal" value={form.price} onChange={set("price")} placeholder="49,00" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pages">Páginas</Label>
              <Input id="pages" inputMode="numeric" value={form.pages} onChange={set("pages")} placeholder="320" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status">Situação</Label>
              <select
                id="status"
                value={form.status}
                onChange={set("status")}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="published">Publicado</option>
                <option value="draft">Rascunho</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Sinopse</Label>
            <Textarea id="description" rows={4} value={form.description} onChange={set("description")} />
          </div>

          <div className="space-y-1.5">
            <Label>Capa (opcional)</Label>
            <Input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
            {!coverFile && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, cover_tone: tone }))}
                    className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] ${
                      form.cover_tone === tone
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-white/10 text-muted-foreground"
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Arquivo PDF {ebook ? "(substituir)" : ""}</Label>
            <Input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
            <p className="text-[10px] text-muted-foreground">
              O PDF é guardado em armazenamento privado: só quem comprou consegue abrir.
            </p>
          </div>

          {error && <p className="text-[12px] text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}