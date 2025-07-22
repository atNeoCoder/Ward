
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Settings, Trash2, UserPlus, User, Globe, Smartphone, MapPin, BrainCircuit, Activity, Wifi, WifiOff, Loader2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { generateQuote, type QuoteOutput } from '@/ai/flows/generate-quote';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from './ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"


interface StatusBarProps {
  isOnline: boolean;
  setIsOnline: (isOnline: boolean) => void;
  onReset: () => void;
  geolocationStatus: 'checking' | 'granted' | 'denied';
}

interface TrustedContact {
  id: string;
  name: string;
  contact: string;
}

export function StatusBar({ isOnline, setIsOnline, onReset, geolocationStatus }: StatusBarProps) {
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [newContactName, setNewContactName] = useState('');
  const [newContactInfo, setNewContactInfo] = useState('');
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isQuoteDialogOpen, setIsQuoteDialogOpen] = useState(false);
  const [quote, setQuote] = useState<QuoteOutput | null>(null);
  const [isQuoteLoading, setIsQuoteLoading] = useState(false);
  const { toast } = useToast();
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [batteryStatus, setBatteryStatus] = useState({ level: 1, charging: false });


  const handleAddContact = () => {
    if (newContactName.trim() && newContactInfo.trim() && trustedContacts.length < 5) {
      setTrustedContacts([
        ...trustedContacts,
        { id: `contact-${Date.now()}`, name: newContactName, contact: newContactInfo },
      ]);
      setNewContactName('');
      setNewContactInfo('');
      setIsAddContactOpen(false);
    }
  };
  
  const removeContact = (id: string) => {
    setTrustedContacts(trustedContacts.filter(c => c.id !== id));
  };
  
  const handleGenerateQuote = async () => {
    setIsQuoteLoading(true);
    setQuote(null);
    setIsQuoteDialogOpen(true);
    try {
      const result = await generateQuote();
      setQuote(result);
    } catch (error) {
      console.error("Failed to generate quote:", error);
      toast({
        variant: "destructive",
        title: "AI Error",
        description: "Failed to connect to the AI model. Please check the API key and configuration.",
      });
      setIsQuoteDialogOpen(false);
    } finally {
      setIsQuoteLoading(false);
    }
  };
  
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const updateBatteryStatus = () => {
          setBatteryStatus({
            level: battery.level,
            charging: battery.charging,
          });
        };
        updateBatteryStatus();
        battery.addEventListener('levelchange', updateBatteryStatus);
        battery.addEventListener('chargingchange', updateBatteryStatus);
        return () => {
          battery.removeEventListener('levelchange', updateBatteryStatus);
          battery.removeEventListener('chargingchange', updateBatteryStatus);
        };
      });
    }
  }, []);

  const geoIsOn = geolocationStatus === 'granted';


  return (
    <>
      <header className="flex items-center justify-between p-2 md:px-3 w-full h-14 flex-shrink-0 text-muted-foreground hud-border border-t-0 border-x-0">
        <div className="flex items-center gap-3">
           <Button variant="ghost" onClick={onReset} className="p-0 h-auto hover:bg-transparent">
              <h1 className="font-headline text-lg text-glow-primary text-primary">WARD</h1>
            </Button>

          <div className={cn(
            "font-mono text-xs md:text-sm flex items-center gap-2 md:gap-3",
            isOnline ? "text-primary/80" : "text-destructive/80"
          )}>
             <div className="flex items-center gap-1">
                <Globe className="h-4 w-4" />
                <span className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>{isOnline ? "ON" : "OFF"}</span>
             </div>
             <div className="flex items-center gap-1">
                <Smartphone className="h-4 w-4" />
                <span className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>{isOnline ? "ON" : "OFF"}</span>
             </div>
             <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                <span className={cn("font-bold", geoIsOn ? "text-primary" : "text-destructive")}>{geoIsOn ? "ON" : "OFF"}</span>
             </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
            
            <Dialog open={isQuoteDialogOpen} onOpenChange={setIsQuoteDialogOpen}>
                <DialogContent className="hud-border border-primary max-w-lg">
                     <DialogHeader>
                        <DialogTitle className="font-headline text-3xl text-primary text-glow-primary">Quote of the Moment</DialogTitle>
                    </DialogHeader>
                    <div className="min-h-[100px] flex items-center justify-center">
                      {isQuoteLoading ? (
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                      ) : quote ? (
                        <div className="text-center space-y-4">
                            <blockquote className="text-xl italic border-l-4 border-primary pl-4">
                              {quote.quote}
                            </blockquote>
                            <p className="text-right text-muted-foreground">- {quote.author}</p>
                        </div>
                      ) : (
                         <p className="text-muted-foreground">Generating quote...</p>
                      )}
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setIsQuoteDialogOpen(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

             <div className="flex items-center gap-1 text-xs md:text-sm">
                <BrainCircuit className="h-4 w-4 text-primary" />
                <span className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>ON</span>
                 <Button variant="link" onClick={handleGenerateQuote} className="text-muted-foreground hover:text-foreground h-auto p-0 text-xs md:text-sm font-mono">
                  ({isOnline ? 'Gemini' : 'Gemma'})
                </Button>
             </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                  <Settings />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56 hud-border">
                <DropdownMenuItem onSelect={() => setIsStatusOpen(true)}>
                  <Activity className="mr-2 h-4 w-4" />
                  <span>System Status</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setIsSettingsOpen(true)}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>System Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setIsInfoOpen(true)}>
                  <Info className="mr-2 h-4 w-4" />
                  <span>About Ward</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={isStatusOpen} onOpenChange={setIsStatusOpen}>
              <DialogContent className="hud-border border-primary max-w-lg">
                <DialogHeader>
                  <DialogTitle className="font-headline text-3xl text-primary text-glow-primary">System Status</DialogTitle>
                  <DialogDescription>Overview of all system parameters.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 text-sm my-4">
                    <div className="font-semibold text-foreground/80">Internet:</div>
                    <div className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>{isOnline ? "Connected" : "Disconnected"}</div>
                    
                    <div className="font-semibold text-foreground/80">Mobile Network:</div>
                    <div className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>{isOnline ? "Connected" : "Disconnected"}</div>

                    <div className="font-semibold text-foreground/80">Geolocation:</div>
                    <div className={cn("font-bold", geoIsOn ? "text-primary" : "text-destructive")}>{geolocationStatus}</div>

                    <div className="font-semibold text-foreground/80">AI Model:</div>
                    <div className={cn("font-bold", isOnline ? "text-primary" : "text-destructive")}>{isOnline ? 'Gemini (Online)' : 'Gemma (Offline)'}</div>

                     <div className="font-semibold text-foreground/80">Device Power:</div>
                    <div className={cn("font-bold", batteryStatus.charging ? "text-primary" : "text-foreground/90")}>
                        {Math.round(batteryStatus.level * 100)}% {batteryStatus.charging ? '(Charging)' : ''}
                    </div>
                </div>
                 <DialogFooter>
                      <Button onClick={() => setIsStatusOpen(false)}>Close</Button>
                    </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isInfoOpen} onOpenChange={setIsInfoOpen}>
                <DialogContent className="hud-border border-primary max-w-lg">
                     <DialogHeader>
                        <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">Ward: Survival AI</DialogTitle>
                         <p className="font-headline text-md text-destructive/90 pt-1">
                          Salvation comes to the prepared
                        </p>
                    </DialogHeader>
                    
                    <ScrollArea className="max-h-[60vh] -mr-4 pr-4">
                    <div className="text-sm text-foreground/80 space-y-4 my-4">
                       <p>
                        Ward is a next-gen survival assistant using advanced AI for critical analysis in high-stakes situations.
                        </p>
                        
                        <div className="p-4 rounded-lg bg-input/80 border border-border">
                             <h3 className="font-headline text-accent text-lg flex items-center gap-2 mb-2">
                                <Image src="/unseen_logo.svg" alt="UNSEEN ENGINE Logo" width={16} height={16} data-ai-hint="logo"/>
                                <span className="font-bold">Powered by UNSEEN ENGINE</span>
                            </h3>
                             <p className="text-xs text-muted-foreground">
                               Mission-critical computer vision solutions.
                            </p>
                        </div>

                         <p>
                         Core AI analysis is performed by a dual-model system for maximum reliability:
                        </p>
                        <div className="text-foreground/80 text-xs space-y-2">
                            <div className="flex items-center gap-2">
                                 <Image src="/google-gemini-icon.svg" alt="Gemini Logo" width={16} height={16} data-ai-hint="logo"/>
                                 <span><span className="font-semibold text-primary">Online:</span> Google Gemini for SOTA analysis.</span>
                            </div>
                             <div className="flex items-center gap-2">
                                 <Image src="/gemma-color.svg" alt="Gemma Logo" width={16} height={16} data-ai-hint="logo"/>
                                 <span><span className="font-semibold text-destructive">Offline:</span> Google Gemma for on-device analysis.</span>
                            </div>
                        </div>
                    </div>
                    </ScrollArea>

                    <DialogFooter className="pt-2">
                      <Button onClick={() => setIsInfoOpen(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogContent className="hud-border max-w-md max-h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="font-headline text-2xl text-primary text-glow-primary">System Settings</DialogTitle>
                        <DialogDescription>
                            Manage application state and trusted contacts.
                        </DialogDescription>
                    </DialogHeader>
                    
                    <ScrollArea className="flex-1 -mr-6 pr-6">
                        <div className="space-y-4 py-4">
                            <div className="space-y-3">
                               <h3 className="text-lg font-headline text-accent">AI Model Selection</h3>
                                <RadioGroup
                                    value={isOnline ? 'online' : 'offline'}
                                    onValueChange={(value) => setIsOnline(value === 'online')}
                                    className="space-y-2"
                                >
                                    <Label htmlFor="online-mode" className="flex items-start gap-4 space-y-1 bg-input p-3 rounded-md cursor-pointer has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-primary border border-transparent">
                                        <RadioGroupItem value="online" id="online-mode" className="mt-1"/>
                                        <div className="grid gap-1.5 leading-none">
                                            <span className="font-semibold text-primary flex items-center gap-2">
                                                <Wifi className="h-4 w-4" /> Online Mode (Gemini)
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                Uses the latest Gemini model via API for the highest quality analysis. Requires an internet connection.
                                            </span>
                                        </div>
                                    </Label>
                                    <Label htmlFor="offline-mode" className="flex items-start gap-4 space-y-1 bg-input p-3 rounded-md cursor-pointer has-[[data-state=checked]]:border-destructive has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-destructive border border-transparent">
                                        <RadioGroupItem value="offline" id="offline-mode" className="mt-1"/>
                                        <div className="grid gap-1.5 leading-none">
                                             <span className="font-semibold text-destructive flex items-center gap-2">
                                                <WifiOff className="h-4 w-4" /> Offline Mode (Gemma)
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                Uses the onboard Gemma model for analysis without an internet connection. Ensures functionality anywhere.
                                            </span>
                                        </div>
                                    </Label>
                                </RadioGroup>
                            </div>

                            <div className="space-y-2 pt-4 border-t border-border">
                               <h3 className="text-lg font-headline text-accent">Trusted Contacts ({trustedContacts.length}/5)</h3>
                                <ScrollArea className="max-h-48 pr-2">
                                <div className="space-y-2">
                                    {trustedContacts.length > 0 ? trustedContacts.map(contact => (
                                        <div key={contact.id} className="flex items-center justify-between bg-input p-2 rounded-md">
                                            <div className="flex items-center gap-2">
                                              <User className="h-5 w-5 text-muted-foreground" />
                                              <div>
                                                <p className="font-semibold text-sm">{contact.name}</p>
                                                <p className="text-xs text-muted-foreground">{contact.contact}</p>
                                              </div>
                                            </div>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Delete Trusted Contact?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Are you sure you want to remove <span className="font-bold">{contact.name}</span> from your trusted contacts? This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => removeContact(contact.id)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground text-center py-2">No contacts added.</p>}
                                </div>
                                </ScrollArea>

                                 <Dialog open={isAddContactOpen} onOpenChange={setIsAddContactOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="default" className="w-full" disabled={trustedContacts.length >= 5}>
                                            <UserPlus className="mr-2" /> Add Trusted Contact
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="hud-border">
                                        <DialogHeader>
                                            <DialogTitle className="font-headline text-xl text-primary">Add New Contact</DialogTitle>
                                        </DialogHeader>
                                        <div className="grid gap-4 py-4">
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="name" className="text-right">Name</Label>
                                                <Input id="name" value={newContactName} onChange={(e) => setNewContactName(e.target.value)} className="col-span-3" />
                                            </div>
                                            <div className="grid grid-cols-4 items-center gap-4">
                                                <Label htmlFor="contact" className="text-right">Contact Info</Label>
                                                <Input id="contact" value={newContactInfo} onChange={(e) => setNewContactInfo(e.target.value)} placeholder="e.g. Telegram @username" className="col-span-3" />
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setIsAddContactOpen(false)}>Cancel</Button>
                                            <Button onClick={handleAddContact}>Add Contact</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                 </Dialog>
                            </div>
                            <div className="space-y-2 pt-4 border-t border-border">
                                <h3 className="font-headline text-lg text-destructive">Danger Zone</h3>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                       <Button
                                            variant="link"
                                            className="text-destructive p-0 h-auto justify-start hover:text-destructive/80"
                                        >
                                            Reset Application Data
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="hud-border border-destructive">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="font-headline text-2xl text-destructive text-glow-destructive">Confirm Application Reset</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        This action is irreversible and will permanently delete all recorded data and reset the application to its initial state. Only proceed if you are starting a new scenario.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={onReset} className="bg-destructive hover:bg-destructive/90">
                                            Confirm Reset
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    </ScrollArea>
                    <div className="flex-shrink-0 mt-auto pt-4">
                      <Button onClick={() => setIsSettingsOpen(false)} className="w-full">Close</Button>
                    </div>
                </DialogContent>
            </Dialog>

        </div>
      </header>
    </>
  );
}

    