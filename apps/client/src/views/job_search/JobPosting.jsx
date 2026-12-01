import { useState, useEffect } from 'react';
import Filters from '../../components/job_search_views/Filters';
import JobList from '../../components/job_search_views/JobList';
import { SortJobs } from '../../utils/sorting';
import { GetJobHistory } from '../../utils/Api';
import { useAuth } from '../../utils/Auth';
import './JobPosting.scss';

/**
 * Job Posting
 * 
 * contains:
 * - filters where it filters the content of the jobs
 * - list of jobs in the style of post it notes
 * 
 * @param {Array} jobs
 * @param setSelectedJob 
 * @returns 
 */
export default function JobPosting({ jobs = [], setSelectedJob }) {
  const { token } = useAuth();

  const [filters, setFilters] = useState({
    employmentTypes: [],
    minSalary: 0,
    sortBy: "recent",
    applied: "all",
  });

  const [appliedIds, setAppliedIds] = useState(new Set());
  useEffect(() => {
    if (!token) return;

    async function loadHistory() {
      try {
        const history = (await GetJobHistory(token)) ?? [];
        setAppliedIds(new Set(history.map((entry) => entry.jobId)));
      } catch (err) {
        console.error("Failed to load job history:", err);
      }
    }

    loadHistory();
  }, [token]);

  const list = Array.isArray(jobs) ? jobs : [];

  const filteredJobs = list.filter((job) => {
    const matchesType =
      filters.employmentTypes.length === 0 ||
      filters.employmentTypes.includes(job.employmentType);
    const matchesSalary = job.salary >= filters.minSalary;

    const hasApplied = appliedIds.has(job.jobId);
    const matchesApplied =
      filters.applied === "all" ||
      (filters.applied === "applied" && hasApplied) ||
      (filters.applied === "notApplied" && !hasApplied);

    return matchesType && matchesSalary && matchesApplied;
  });
  
  const sortedJobs = SortJobs(filteredJobs, filters.sortBy);

  return (
    <div className="job-posting">
      <Filters filters={filters} setFilters={setFilters} />
      <JobList jobs={sortedJobs} setSelectedJob={setSelectedJob} />
    </div>
  );
}