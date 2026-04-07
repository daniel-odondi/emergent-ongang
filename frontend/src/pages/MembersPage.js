import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const MembersPage = () => {
  const [members, setMembers] = useState([]);
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    membership_id: '',
    join_date: ''
  });

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = members.filter(member =>
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.phone.includes(searchQuery) ||
        member.membership_id.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredMembers(filtered);
    } else {
      setFilteredMembers(members);
    }
  }, [searchQuery, members]);

  const fetchMembers = async () => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/members`, {
        withCredentials: true
      });
      setMembers(data);
      setFilteredMembers(data);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingMember) {
        await axios.put(
          `${BACKEND_URL}/api/members/${editingMember.id}`,
          formData,
          { withCredentials: true }
        );
      } else {
        await axios.post(
          `${BACKEND_URL}/api/members`,
          formData,
          { withCredentials: true }
        );
      }
      setIsDialogOpen(false);
      resetForm();
      fetchMembers();
    } catch (error) {
      console.error('Error saving member:', error);
      alert(error.response?.data?.detail || 'Error saving member');
    }
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone,
      membership_id: member.membership_id,
      join_date: member.join_date
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (memberId) => {
    if (window.confirm('Are you sure you want to delete this member?')) {
      try {
        await axios.delete(`${BACKEND_URL}/api/members/${memberId}`, {
          withCredentials: true
        });
        fetchMembers();
      } catch (error) {
        console.error('Error deleting member:', error);
        alert(error.response?.data?.detail || 'Error deleting member');
      }
    }
  };

  const resetForm = () => {
    setEditingMember(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      membership_id: '',
      join_date: ''
    });
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    resetForm();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-text-secondary">Loading members...</p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="members-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-2">
            Members
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">
            Manage alumni and friends
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-member-button"
              onClick={resetForm}
              className="bg-primary text-white hover:bg-primary-hover rounded-lg px-4 py-2"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Member
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-background-paper">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl text-text-primary">
                {editingMember ? 'Edit Member' : 'Add New Member'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  data-testid="member-name-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  data-testid="member-email-input"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  data-testid="member-phone-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="membership_id">Membership ID</Label>
                <Input
                  id="membership_id"
                  data-testid="member-membership-id-input"
                  value={formData.membership_id}
                  onChange={(e) => setFormData({ ...formData, membership_id: e.target.value })}
                  required
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="join_date">Join Date</Label>
                <Input
                  id="join_date"
                  data-testid="member-join-date-input"
                  type="date"
                  value={formData.join_date}
                  onChange={(e) => setFormData({ ...formData, join_date: e.target.value })}
                  required
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <Button
                  type="submit"
                  data-testid="save-member-button"
                  className="flex-1 bg-primary text-white hover:bg-primary-hover rounded-lg"
                >
                  {editingMember ? 'Update' : 'Create'}
                </Button>
                <Button
                  type="button"
                  onClick={handleDialogClose}
                  variant="outline"
                  className="flex-1 border-border rounded-lg"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-background-paper p-4 rounded-xl border border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input
            data-testid="members-search-input"
            placeholder="Search members by name, email, phone, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background border-border rounded-lg"
          />
        </div>
      </div>

      <div className="bg-background-paper rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-background/50">
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Name
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Email
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Phone
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Membership ID
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Join Date
                </th>
                <th className="text-right py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length > 0 ? (
                filteredMembers.map((member, index) => (
                  <tr
                    key={member.id}
                    data-testid={`member-row-${index}`}
                    className={index % 2 === 0 ? 'bg-background-paper' : 'bg-background/50'}
                  >
                    <td className="py-4 px-4 text-text-primary font-medium">{member.name}</td>
                    <td className="py-4 px-4 text-text-secondary">{member.email}</td>
                    <td className="py-4 px-4 text-text-secondary">{member.phone}</td>
                    <td className="py-4 px-4 text-text-secondary">{member.membership_id}</td>
                    <td className="py-4 px-4 text-text-secondary">{member.join_date}</td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          data-testid={`edit-member-${index}`}
                          onClick={() => handleEdit(member)}
                          variant="ghost"
                          size="sm"
                          className="text-primary hover:bg-primary/10 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          data-testid={`delete-member-${index}`}
                          onClick={() => handleDelete(member.id)}
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-text-muted">
                    No members found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MembersPage;
