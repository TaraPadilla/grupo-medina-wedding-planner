import { Folder, Cloud } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function FilesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="section-label">Archivos</p>
        <h1 className="font-serif text-3xl font-light text-charcoal">Repositorio del proyecto</h1>
      </div>

      <Card>
        <CardContent className="p-8 max-w-2xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-rose-400 mb-4">
            <Cloud className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h3 className="font-serif text-2xl font-light text-charcoal mb-2">
            Requiere configurar almacenamiento
          </h3>
          <p className="text-sm text-charcoal/65 leading-relaxed">
            La gestión de archivos requiere conectar un servicio de almacenamiento en la nube como
            <strong> Cloudinary</strong> o <strong>Amazon S3</strong>. Esto se hace en el momento del despliegue,
            agregando las credenciales correspondientes en las variables de entorno (<code>.env</code>).
          </p>
          <p className="text-sm text-charcoal/65 mt-3 leading-relaxed">
            Una vez configurado, esta sección permitirá:
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-charcoal/70">
            <li className="flex items-start gap-2">
              <span className="text-rose-400 mt-0.5">·</span>
              Subir documentos, imágenes, contratos, facturas en PDF
            </li>
            <li className="flex items-start gap-2">
              <span className="text-rose-400 mt-0.5">·</span>
              Organizar por carpetas (Contratos, Inspiración, Logística...)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-rose-400 mt-0.5">·</span>
              Compartir con permisos: visible para el cliente, visible para proveedores
            </li>
            <li className="flex items-start gap-2">
              <span className="text-rose-400 mt-0.5">·</span>
              Generar enlaces de descarga directos
            </li>
          </ul>
          <p className="text-xs text-charcoal/50 mt-4 italic">
            Esto está marcado en el roadmap como una integración de despliegue, no de código.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
