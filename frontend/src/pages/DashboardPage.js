import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { TrendingUp, Users, FolderKanban, DollarSign } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [topContributors, setTopContributors] = useState([]);
  const [projectContributions, setProjectContributions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, contributorsRes, projectsRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/dashboard/stats`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/dashboard/top-contributors`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/dashboard/project-contributions`, { withCredentials: true })
      ]);

      setStats(statsRes.data);
      setTopContributors(contributorsRes.data);
      setProjectContributions(projectsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-text-secondary">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Members',
      value: stats?.total_members || 0,
      icon: Users,
      color: 'bg-primary',
      testId: 'stat-total-members'
    },
    {
      title: 'Total Projects',
      value: stats?.total_projects || 0,
      icon: FolderKanban,
      color: 'bg-accent-terracotta',
      testId: 'stat-total-projects'
    },
    {
      title: 'Total Funds Raised',
      value: `Ksh ${(stats?.total_funds || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'bg-accent-ochre',
      testId: 'stat-total-funds'
    },
    {
      title: 'Total Contributions',
      value: stats?.total_contributions || 0,
      icon: TrendingUp,
      color: 'bg-primary',
      testId: 'stat-total-contributions'
    }
  ];

  const projectChartData = {
    labels: projectContributions.map(p => p.project_name),
    datasets: [
      {
        label: 'Contributed (Ksh)',
        data: projectContributions.map(p => p.total_contributed),
        backgroundColor: '#2A4D3B',
        borderRadius: 8
      },
      {
        label: 'Target (Ksh)',
        data: projectContributions.map(p => p.target_amount),
        backgroundColor: '#D47A6A',
        borderRadius: 8
      }
    ]
  };

  const contributorPieData = {
    labels: topContributors.slice(0, 5).map(c => c.member_name),
    datasets: [
      {
        data: topContributors.slice(0, 5).map(c => c.total_contributed),
        backgroundColor: ['#2A4D3B', '#D47A6A', '#D9A05B', '#5E735D', '#A16550'],
        borderWidth: 0
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          font: {
            family: 'IBM Plex Sans',
            size: 12
          },
          color: '#1E1C1A'
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          font: {
            family: 'IBM Plex Sans'
          },
          color: '#6B655C'
        }
      },
      y: {
        grid: {
          color: '#E2DCD0',
          borderDash: [3, 3]
        },
        ticks: {
          font: {
            family: 'IBM Plex Sans'
          },
          color: '#6B655C'
        }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          font: {
            family: 'IBM Plex Sans',
            size: 12
          },
          color: '#1E1C1A'
        }
      }
    }
  };

  return (
    <div data-testid="dashboard-page" className="space-y-8">
      <div>
        <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-2">
          Dashboard
        </h1>
        <p className="text-base leading-relaxed text-text-secondary">
          Overview of contributions and projects
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              data-testid={stat.testId}
              className="bg-background-paper p-6 rounded-xl border border-border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-sm uppercase tracking-[0.2em] font-semibold text-text-muted mb-2">
                {stat.title}
              </h3>
              <p className="text-2xl sm:text-3xl font-heading font-semibold text-text-primary">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-background-paper p-6 rounded-xl border border-border shadow-sm">
          <h2 className="text-xl sm:text-2xl font-heading tracking-tight leading-snug text-text-primary mb-6">
            Project Contributions
          </h2>
          <div className="h-80">
            {projectContributions.length > 0 ? (
              <Bar data={projectChartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-text-muted">
                No project data available
              </div>
            )}
          </div>
        </div>

        <div className="bg-background-paper p-6 rounded-xl border border-border shadow-sm">
          <h2 className="text-xl sm:text-2xl font-heading tracking-tight leading-snug text-text-primary mb-6">
            Top 5 Contributors
          </h2>
          <div className="h-80">
            {topContributors.length > 0 ? (
              <Pie data={contributorPieData} options={pieOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-text-muted">
                No contributor data available
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-background-paper p-6 rounded-xl border border-border shadow-sm">
        <h2 className="text-xl sm:text-2xl font-heading tracking-tight leading-snug text-text-primary mb-6">
          Top Contributors Leaderboard
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Rank
                </th>
                <th className="text-left py-3 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Name
                </th>
                <th className="text-left py-3 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Email
                </th>
                <th className="text-right py-3 px-4 text-sm uppercase tracking-[0.2em] font-semibold text-text-muted">
                  Total Contributed
                </th>
              </tr>
            </thead>
            <tbody>
              {topContributors.length > 0 ? (
                topContributors.map((contributor, index) => (
                  <tr
                    key={contributor.member_id}
                    data-testid={`contributor-row-${index}`}
                    className={index % 2 === 0 ? 'bg-background/50' : 'bg-background-paper'}
                  >
                    <td className="py-3 px-4 text-text-primary font-medium">{index + 1}</td>
                    <td className="py-3 px-4 text-text-primary">{contributor.member_name}</td>
                    <td className="py-3 px-4 text-text-secondary">{contributor.member_email}</td>
                    <td className="py-3 px-4 text-right text-primary font-semibold">
                      Ksh {contributor.total_contributed.toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-text-muted">
                    No contributions yet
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

export default DashboardPage;