import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { EmergencyContact, InsertEmergencyContact } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertEmergencyContactSchema } from "@shared/schema";
import { UserPlus, Phone, Mail, Trash2, Edit, Users, AlertCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Contacts() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  const { toast } = useToast();

  const { data: contacts, isLoading } = useQuery<EmergencyContact[]>({
    queryKey: ["/api/contacts"],
  });

  const form = useForm<InsertEmergencyContact>({
    resolver: zodResolver(insertEmergencyContactSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      relationship: "",
      priority: "normal",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertEmergencyContact) => {
      return await apiRequest("POST", "/api/contacts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "연락처 추가됨 / Contact Added",
        description: "긴급 연락처가 성공적으로 추가되었습니다 / Emergency contact has been added successfully",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertEmergencyContact }) => {
      return await apiRequest("PUT", `/api/contacts/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      setEditingContact(null);
      form.reset();
      toast({
        title: "연락처 수정됨 / Contact Updated",
        description: "긴급 연락처가 수정되었습니다 / Emergency contact has been updated",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "연락처 삭제됨 / Contact Deleted",
        description: "긴급 연락처가 삭제되었습니다 / Emergency contact has been deleted",
      });
    },
  });

  const onSubmit = (data: InsertEmergencyContact) => {
    if (editingContact) {
      updateMutation.mutate({ id: editingContact.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (contact: EmergencyContact) => {
    setEditingContact(contact);
    form.reset({
      name: contact.name,
      phone: contact.phone,
      email: contact.email || "",
      relationship: contact.relationship || "",
      priority: contact.priority as "high" | "normal" | "low",
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("정말 이 연락처를 삭제하시겠습니까? / Are you sure you want to delete this contact?")) {
      deleteMutation.mutate(id);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge variant="destructive" className="text-xs">높음 / High</Badge>;
      case "low":
        return <Badge variant="secondary" className="text-xs">낮음 / Low</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">보통 / Normal</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-md px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="h-7 w-7 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">긴급 연락처</h1>
                <p className="text-sm text-muted-foreground">Emergency Contacts</p>
              </div>
            </div>
            <Dialog open={isAddDialogOpen || editingContact !== null} onOpenChange={(open) => {
              if (!open) {
                setIsAddDialogOpen(false);
                setEditingContact(null);
                form.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => setIsAddDialogOpen(true)}
                  className="gap-2"
                  data-testid="button-add-contact"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">추가 / Add</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingContact ? "연락처 수정 / Edit Contact" : "연락처 추가 / Add Contact"}
                  </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>이름 / Name *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="홍길동"
                              {...field}
                              data-testid="input-contact-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>전화번호 / Phone *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="010-1234-5678"
                              type="tel"
                              {...field}
                              data-testid="input-contact-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>이메일 / Email</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="example@email.com"
                              type="email"
                              {...field}
                              data-testid="input-contact-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="relationship"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>관계 / Relationship</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="가족, 친구, 동료 / Family, Friend, Colleague"
                              {...field}
                              data-testid="input-contact-relationship"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>우선순위 / Priority</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-contact-priority">
                                <SelectValue placeholder="선택하세요 / Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="high">높음 / High</SelectItem>
                              <SelectItem value="normal">보통 / Normal</SelectItem>
                              <SelectItem value="low">낮음 / Low</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={createMutation.isPending || updateMutation.isPending}
                        data-testid="button-submit-contact"
                      >
                        {(createMutation.isPending || updateMutation.isPending) && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {editingContact ? "수정 / Update" : "추가 / Add"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-md px-4 py-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !contacts || contacts.length === 0 ? (
          <Card className="p-12 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">연락처 없음 / No Contacts</h3>
            <p className="mb-6 text-sm text-muted-foreground">
              긴급 상황에 연락할 사람을 추가하세요
              <br />
              Add people to contact in emergencies
            </p>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-first-contact">
              <UserPlus className="mr-2 h-4 w-4" />
              첫 연락처 추가 / Add First Contact
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => (
              <Card
                key={contact.id}
                className="group p-4 transition-all hover-elevate"
                data-testid={`card-contact-${contact.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold" data-testid={`text-contact-name-${contact.id}`}>
                        {contact.name}
                      </h3>
                      {getPriorityBadge(contact.priority)}
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        <span data-testid={`text-contact-phone-${contact.id}`}>{contact.phone}</span>
                      </div>
                      {contact.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          <span data-testid={`text-contact-email-${contact.id}`}>{contact.email}</span>
                        </div>
                      )}
                      {contact.relationship && (
                        <Badge variant="secondary" className="mt-1 text-xs">
                          {contact.relationship}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(contact)}
                      data-testid={`button-edit-${contact.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(contact.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-${contact.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
