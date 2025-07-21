
'use client';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Siren } from 'lucide-react';

interface IncomingTransmissionDialogProps {
    transmission: { title: string, message: string } | null;
    onClose: () => void;
}

export function IncomingTransmissionDialog({ transmission, onClose }: IncomingTransmissionDialogProps) {

  return (
    <Dialog open={!!transmission} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="hud-border border-primary max-w-lg">
        <DialogHeader>
            <div className="flex flex-col items-center text-center">
                 <Siren className="h-16 w-16 text-primary text-glow-primary mb-4" />
                 <DialogTitle className="font-headline text-3xl text-primary text-glow-primary">{transmission?.title}</DialogTitle>
                 <DialogDescription className="text-muted-foreground mt-2 text-base">
                    {transmission?.message}
                </DialogDescription>
            </div>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <Button onClick={onClose} className="w-full text-lg h-12">Acknowledge</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
