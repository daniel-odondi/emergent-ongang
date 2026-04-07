import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { useAuth } from '../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ContributionsPage = () => {
  const { user } = useAuth();
  const [contributions, setContributions] = useState([]);
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingContribution, setEditingContribution] = useState(null);
  const [formData, setFormData] = useState({
    member_id: '',
    project_id: '',
    amount: '',
    payment_method: 'M-Pesa',
    reference_code: '',
    date: new Date().toISOString().split('T')[0]
  });

  const canManage = user?.role === 'admin' || user?.role === 'treasurer';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [contribRes, membersRes, projectsRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/contributions`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/members`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/projects`, { withCredentials: true })
      ]);

      setContributions(contribRes.data);
      setMembers(membersRes.data);
      setProjects(projectsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        amount: parseFloat(formData.amount)
      };

      if (editingContribution) {
        await axios.put(
          `${BACKEND_URL}/api/contributions/${editingContribution.id}`,
          payload,
          { withCredentials: true }
        );
      } else {
        await axios.post(
          `${BACKEND_URL}/api/contributions`,
          payload,
          { withCredentials: true }
        );
      }
      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving contribution:', error);
      alert(error.response?.data?.detail || 'Error saving contribution');
    }
  };

  const handleEdit = (contribution) => {
    setEditingContribution(contribution);
    setFormData({
      member_id: contribution.member_id,
      project_id: contribution.project_id,
      amount: contribution.amount.toString(),
      payment_method: contribution.payment_method,
      reference_code: contribution.reference_code,
      date: contribution.date
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (contributionId) => {
    if (window.confirm('Are you sure you want to delete this contribution?')) {
      try {
        await axios.delete(`${BACKEND_URL}/api/contributions/${contributionId}`, {
          withCredentials: true
        });
        fetchData();
      } catch (error) {
        console.error('Error deleting contribution:', error);
        alert(error.response?.data?.detail || 'Error deleting contribution');
      }
    }
  };

  const resetForm = () => {
    setEditingContribution(null);
    setFormData({
      member_id: '',
      project_id: '',
      amount: '',
      payment_method: 'M-Pesa',
      reference_code: '',
      date: new Date().toISOString().split('T')[0]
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
          <p className="mt-4 text-text-secondary">Loading contributions...</p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="contributions-page" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-2">
            Contributions
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">
            Track all monetary contributions
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-contribution-button"
              onClick={resetForm}
              className="bg-primary text-white hover:bg-primary-hover rounded-lg px-4 py-2"
            >
              <Plus className="w-4 h-4 mr-2" />
              Record Contribution
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-background-paper max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl text-text-primary">
                {editingContribution ? 'Edit Contribution' : 'Record New Contribution'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="member_id">Member</Label>
                <Select
                  value={formData.member_id}
                  onValueChange={(value) => setFormData({ ...formData, member_id: value })}
                >
                  <SelectTrigger data-testid="contribution-member-select" className="bg-background-paper border-border rounded-lg">
                    <SelectValue placeholder="Select member" />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name} ({member.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="project_id">Project</Label>
                <Select
                  value={formData.project_id}
                  onValueChange={(value) => setFormData({ ...formData, project_id: value })}
                >
                  <SelectTrigger data-testid="contribution-project-select" className="bg-background-paper border-border rounded-lg">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (Ksh)</Label>
                  <Input
                    id="amount"
                    data-testid="contribution-amount-input"
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    className="bg-background-paper border-border rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    data-testid="contribution-date-input"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    className="bg-background-paper border-border rounded-lg"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_method">Payment Method</Label>
                <Select
                  value={formData.payment_method}
                  onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
                >
                  <SelectTrigger data-testid="contribution-payment-method-select" className="bg-background-paper border-border rounded-lg">
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M-Pesa" data-testid="payment-mpesa-option">M-Pesa</SelectItem>
                    <SelectItem value="Bank" data-testid="payment-bank-option">Bank Transfer</SelectItem>
                    <SelectItem value="Cash" data-testid="payment-cash-option">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reference_code">Reference Code</Label>
                <Input
                  id="reference_code"
                  data-testid="contribution-reference-input"
                  value={formData.reference_code}
                  onChange={(e) => setFormData({ ...formData, reference_code: e.target.value })}
                  required
                  placeholder="e.g., MPESA123456"
                  className="bg-background-paper border-border rounded-lg"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <Button
                  type="submit"
                  data-testid="save-contribution-button"
                  className="flex-1 bg-primary text-white hover:bg-primary-hover rounded-lg"
                >
                  {editingContribution ? 'Update' : 'Record'}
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

      <div className="bg-background-paper rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-background/50">
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Member
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Project
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Amount
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Payment Method
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Reference
                </th>
                <th className="text-left py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Date
                </th>
                {canManage && (
                  <th className="text-right py-4 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {contributions.length > 0 ? (
                contributions.map((contribution, index) => (
                  <tr
                    key={contribution.id}
                    data-testid={`contribution-row-${index}`}
                    className={index % 2 === 0 ? 'bg-background-paper' : 'bg-background/50'}
                  >
                    <td className="py-4 px-4 text-text-primary font-medium">
                      {contribution.member_name || 'Unknown'}
                    </td>
                    <td className="py-4 px-4 text-text-secondary">
                      {contribution.project_name || 'Unknown'}
                    </td>
                    <td className="py-4 px-4 text-primary font-semibold">
                      Ksh {contribution.amount.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-text-secondary">{contribution.payment_method}</td>
                    <td className="py-4 px-4 text-text-secondary font-mono text-sm">
                      {contribution.reference_code}
                    </td>
                    <td className="py-4 px-4 text-text-secondary">{contribution.date}</td>
                    {canManage && (
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            data-testid={`edit-contribution-${index}`}
                            onClick={() => handleEdit(contribution)}
                            variant="ghost"
                            size="sm"
                            className="text-primary hover:bg-primary/10 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            data-testid={`delete-contribution-${index}`}
                            onClick={() => handleDelete(contribution.id)}
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={canManage ? "7" : "6"} className="py-12 text-center text-text-muted">
                    No contributions recorded yet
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

export default ContributionsPage;
