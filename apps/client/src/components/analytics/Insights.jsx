import { useState, useEffect } from 'react';
import { useAuth } from '../../utils/Auth';
import {GetAnalyticsApi} from '../../utils/Api';
import {
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import './Insight.scss';

/**
 * Analytics
 * Shows pie chart
 * 
 * @returns Analytics component
 */
export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const { token } = useAuth();

  useEffect(() => {
    const SeeHistory = async () => {
      const data = await GetAnalyticsApi(token);
      if (!data) return;
      setAnalytics(data);
    };
    SeeHistory();
  }, [token]);
  
  return (
    <section className='analytics'>
      <main className='main-analytics'>
        <h2> Analytics </h2>

        {analytics && 
          <div className='charts'>
            <JobApplicationAnalytics byStatus={analytics.byStatus} />
            <WeeklyApplicationsAnalytics analytics={analytics.submittedOverTime} />
          </div>
        }
      </main>
    </section>
  );
}

/**
 * 
 * from: https://recharts.github.io/en-US/examples/PieChartWithCustomizedLabel/
 * @param {*} param0 
 */
function JobApplicationAnalytics({ byStatus }) {
  const statuses = [
    { name: 'Applied', key: 'Applied', color: 'rgb(121, 116, 116)' },
    { name: 'Under Review', key: 'Under_Review', color: 'rgb(227, 138, 35)' },
    { name: 'Interview', key: 'Interview', color: 'rgb(49, 49, 190)' },
    { name: 'Offered', key: 'Offered', color: 'rgb(73, 204, 73)' },
    { name: 'Rejected', key: 'Rejected', color: 'rgb(151, 31, 31)' }
  ].map((status) => ({
    ...status,
    value: byStatus[status.key] ?? 0,
    fill: status.color
  }));
  const data = statuses.filter((status) => status.value > 0);

  return (
    <section className='job-application-analytics'>
      <h2>Applications by status</h2>
      {data.length > 0 ? (
      <PieChart style={{ width: '100%', maxWidth: '500px', maxHeight: '80vh', aspectRatio: 1 }} responsive>
          <Pie
            data={data}
            labelLine={false}
            label={renderCustomizedLabel}
            dataKey="value"
            isAnimationActive={true}
          />
        </PieChart>
      ) : (
        <p> No applications yet. </p>
      )}
      <ul className='legend'>
        {statuses.map((status) => (
          <li key={status.key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span aria-hidden="true" style={{ width: '0.8rem', height: '0.8rem', backgroundColor: status.color }} />
            {status.name}: {status.value}
          </li>
        ))}
      </ul>
    </section>
  )
};

/**
 * 
 * for some reason, css margin right doesn't work so had to do inline
 * from: https://recharts.github.io/en-US/examples/PieChartWithCustomizedLabel/
 * @param {*} param0 
 */
function WeeklyApplicationsAnalytics({ analytics }) {
  return (
    <section className='weekly-applications-analytics'>
      <h2> Weekly applications </h2>
      {analytics.length > 0 ? (
        <div className='weekly-applications-chart'>
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart data={analytics} margin={{right: 40}}>
              <CartesianGrid strokeDasharray='3 3' />
              <XAxis dataKey='weekStart' />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line
                type='monotone'
                dataKey='count'
                name='Applications'
                stroke='#a1b6e4'
                strokeWidth={2}
                dot
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p> No application history yet. </p>
      )}
    </section>
  );
}

// HELPERS

const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, name, value }) => {
  if (cx == null || cy == null || innerRadius == null || outerRadius == null) {
    return null;
  }
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const ncx = Number(cx);
  const x = ncx + radius * Math.cos(-(midAngle ?? 0) * RADIAN);
  const ncy = Number(cy);
  const y = ncy + radius * Math.sin(-(midAngle ?? 0) * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor={x > ncx ? 'start' : 'end'} dominantBaseline="central">
      {`${name} (${value})`}
    </text>
  );
};
