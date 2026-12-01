import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router';
import { ApplyForJob, GetSpecificJobHistory, GetJobApi } from '../../utils/Api';
import { useAuth } from '../../utils/Auth';

import Job from '../../components/Job/Job';
import Application from '../../components/JobApplication/Application';

import './JobApplication.scss';

/**
 * Job Application
 * Menu in which shows the chosen resume and the details of the job posting
 * 
 * @params job - job object containing all of the information for a job
 */
export default function JobApplication({ job }) {
  const navigate = useNavigate();
  const { jobId } = useParams();
  const { token } = useAuth();
  const [savedJob, setSavedJob] = useState(job);
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  useEffect(() => {
    const getJob = async () => {
      const data = await GetJobApi(jobId);
      if (!data) return;
      setSavedJob(data);
    };

    const SeeIfAlreadyApplied = async () => {
      const data = await GetSpecificJobHistory(jobId, token);
      if (!data) return;
      setAlreadyApplied(true);
    };

    if (savedJob == null) {
      getJob();
    }

    SeeIfAlreadyApplied();
  }, [token, savedJob, jobId]);


  /**
   * on submission 
   *  calls api to apply for job 
   *  sets boolean to true so they can not apply again if successful
   */
  const handleApply = async () => {
      const success = await ApplyForJob(jobId, selectedResumeId, token);

      if (success) {
        setAlreadyApplied(true);
      }
  };

  return (
    <section className='job-application'>
      <main className='main-job-application'>
        <Link className="exit-main-job-application" to="/job-search"> X </Link>

        <section className='resume-application'>
          <h2> Resume </h2>
          <Application handleApply={handleApply} selectedResumeId={selectedResumeId} setSelectedResumeId={setSelectedResumeId} alreadyApplied={alreadyApplied} id={jobId}/>
        </section>

        <section className='job-display'>
          <Job page={"application"} job={savedJob} navigate={navigate} />
        </section>
      </main>
    </section>
  );
}


