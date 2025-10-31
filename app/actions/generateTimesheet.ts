'use server';

import axios from 'axios';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isWeekend } from 'date-fns';

interface GitLabEvent {
  action_name: string;
  created_at: string;
  push_data?: {
    commit_title?: string;
    commit_count?: number;
  };
  project_id?: number;
}

interface GitLabProject {
  id: number;
  name: string;
  path_with_namespace: string;
}

interface DailyActivity {
  date: string;
  commits: string[];
  projects: Set<string>;
  totalCommits: number;
}

export interface TimesheetRow {
  date: string;
  tasks: string;
  totalCommits: number;
  projects: string;
}

interface GenerateTimesheetParams {
  gitlabToken: string;
  gitlabUsername: string;
  month: string;
  fallbackTasks: string;
}

export async function generateTimesheet({
  gitlabToken,
  gitlabUsername,
  month,
  fallbackTasks,
}: GenerateTimesheetParams): Promise<{ success: boolean; timesheet?: TimesheetRow[]; error?: string }> {
  try {
    // Validate inputs
    if (!gitlabToken || !gitlabUsername || !month) {
      return { success: false, error: 'Missing required fields' };
    }

    // Parse the month (format: YYYY-MM)
    const [year, monthNum] = month.split('-').map(Number);
    const startDate = startOfMonth(new Date(year, monthNum - 1));
    const endDate = endOfMonth(new Date(year, monthNum - 1));

    // Validate GitLab token
    try {
      await axios.get('https://gitlab.com/api/v4/user', {
        headers: { 'PRIVATE-TOKEN': gitlabToken },
      });
    } catch (error) {
      return { success: false, error: 'Invalid GitLab token or unable to connect to GitLab' };
    }

    // Fetch user ID
    const userResponse = await axios.get(
      `https://gitlab.com/api/v4/users?username=${gitlabUsername}`,
      {
        headers: { 'PRIVATE-TOKEN': gitlabToken },
      }
    );

    if (!userResponse.data || userResponse.data.length === 0) {
      return { success: false, error: 'User not found' };
    }

    const userId = userResponse.data[0].id;

    // Fetch events for the user
    const events: GitLabEvent[] = [];
    let page = 1;
    const perPage = 100;
    let hasMore = true;

    while (hasMore && page <= 10) {
      // Limit to 10 pages to avoid rate limits
      try {
        const eventsResponse = await axios.get(
          `https://gitlab.com/api/v4/users/${userId}/events`,
          {
            headers: { 'PRIVATE-TOKEN': gitlabToken },
            params: {
              after: format(startDate, 'yyyy-MM-dd'),
              before: format(endDate, 'yyyy-MM-dd'),
              per_page: perPage,
              page,
            },
          }
        );

        if (eventsResponse.data.length === 0) {
          hasMore = false;
        } else {
          events.push(...eventsResponse.data);
          page++;
        }
      } catch (error) {
        console.error('Error fetching events:', error);
        hasMore = false;
      }
    }

    // Fetch project details
    const projectCache = new Map<number, string>();
    const projectIds = [...new Set(events.map((e) => e.project_id).filter(Boolean) as number[])];

    for (const projectId of projectIds) {
      try {
        const projectResponse = await axios.get<GitLabProject>(
          `https://gitlab.com/api/v4/projects/${projectId}`,
          {
            headers: { 'PRIVATE-TOKEN': gitlabToken },
          }
        );
        projectCache.set(projectId, projectResponse.data.name);
      } catch (error) {
        projectCache.set(projectId, `Project ${projectId}`);
      }
    }

    // Aggregate commits by day
    const dailyActivities = new Map<string, DailyActivity>();
    const allDays = eachDayOfInterval({ start: startDate, end: endDate });

    // Initialize all weekdays
    allDays.forEach((day) => {
      if (!isWeekend(day)) {
        const dateStr = format(day, 'yyyy-MM-dd');
        dailyActivities.set(dateStr, {
          date: dateStr,
          commits: [],
          projects: new Set(),
          totalCommits: 0,
        });
      }
    });

    // Process events
    events.forEach((event) => {
      if (event.action_name === 'pushed to' || event.action_name === 'pushed new') {
        const eventDate = format(new Date(event.created_at), 'yyyy-MM-dd');
        const activity = dailyActivities.get(eventDate);

        if (activity) {
          const commitTitle = event.push_data?.commit_title || 'Commit';
          const commitCount = event.push_data?.commit_count || 1;
          const projectName = event.project_id
            ? projectCache.get(event.project_id) || 'Unknown'
            : 'Unknown';

          activity.commits.push(commitTitle);
          activity.projects.add(projectName);
          activity.totalCommits += commitCount;
        }
      }
    });

    // Prepare data for AI
    const dailyData = Array.from(dailyActivities.values()).map((activity) => ({
      date: activity.date,
      commits: activity.commits.length > 0 ? activity.commits : [],
      projects: Array.from(activity.projects),
      totalCommits: activity.totalCommits,
      hasActivity: activity.commits.length > 0,
    }));

    // Collect all commits and projects for context
    const allCommits = events
      .filter((e) => e.action_name === 'pushed to' || e.action_name === 'pushed new')
      .map((e) => e.push_data?.commit_title || 'Commit')
      .filter((c) => c !== 'Commit');
    
    const allProjects = Array.from(new Set(Array.from(projectCache.values())));

    // Call AI to generate summaries with full context
    const timesheet = await generateAITimesheet(dailyData, fallbackTasks, {
      allCommits,
      allProjects,
    });

    return { success: true, timesheet };
  } catch (error: any) {
    console.error('Error generating timesheet:', error);
    return { success: false, error: error.message || 'Internal server error' };
  }
}

async function generateAITimesheet(
  dailyData: any[],
  fallbackTasks: string,
  context: { allCommits: string[]; allProjects: string[] }
): Promise<TimesheetRow[]> {
  const deepseekApiKey = process.env.DEEPSEEK_API_KEY;
  const deepseekApiUrl =
    process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1/chat/completions';

  if (!deepseekApiKey) {
    // Fallback: Generate timesheet without AI
    console.warn('DeepSeek API key not found, generating timesheet without AI');
    
    // Create varied fallback tasks based on context
    const fallbackVariations = [
      `${fallbackTasks}`,
      `Code review and planning for ${context.allProjects[0] || 'project'}`,
      `Documentation and testing activities`,
      `Bug investigation and technical research`,
      `Team collaboration and code review`,
      `Refactoring and optimization work`,
    ];
    
    let fallbackIndex = 0;
    
    return dailyData.map((day) => ({
      date: format(new Date(day.date), 'MMM dd, yyyy'),
      tasks:
        day.commits.length > 0
          ? day.commits.join('; ')
          : fallbackVariations[fallbackIndex++ % fallbackVariations.length],
      totalCommits: day.totalCommits,
      projects: day.projects.join(', ') || context.allProjects.join(', ') || 'N/A',
    }));
  }

  try {
    const prompt = `You are a professional timesheet generator. Given the following GitLab activity data, create concise, professional task descriptions for each day.

**IMPORTANT INSTRUCTIONS FOR DAYS WITHOUT COMMITS:**
For days with NO commits (hasActivity: false), you MUST:
1. Analyze the overall commit patterns from the entire month
2. Consider the projects being worked on: ${context.allProjects.join(', ')}
3. Generate contextually relevant tasks that relate to the actual work being done
4. Use the fallback hint "${fallbackTasks}" as inspiration, but ADAPT it to fit the project context
5. Vary the descriptions - don't repeat the same text for every empty day
6. Make it sound natural and related to the ongoing work (e.g., "Code review and testing for ${context.allProjects[0]}", "Documentation and planning for upcoming features", "Bug fixes and refactoring in ${context.allProjects[0]}")

**Context from the entire month:**
- Projects worked on: ${context.allProjects.join(', ')}
- Sample commits: ${context.allCommits.slice(0, 10).join('; ')}
- Total commits this month: ${context.allCommits.length}

**Daily Data:**
${JSON.stringify(dailyData, null, 2)}

Return ONLY a JSON array with this exact structure (no markdown, no explanation):
[
  {
    "date": "MMM DD, YYYY",
    "tasks": "Professional task description (for days without commits, make it contextually relevant and varied)",
    "totalCommits": number,
    "projects": "comma-separated project names or N/A"
  }
]`;

    const response = await axios.post(
      deepseekApiUrl,
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content:
              'You are a professional timesheet generator. For days without commits, you analyze the overall project context and generate varied, contextually relevant task descriptions that relate to the actual work being done. You never repeat the same generic text. Always respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${deepseekApiKey}`,
        },
      }
    );

    const aiResponse = response.data.choices[0].message.content.trim();

    // Try to parse the AI response
    try {
      // Remove markdown code blocks if present
      const cleanedResponse = aiResponse
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      const parsedData = JSON.parse(cleanedResponse);

      if (Array.isArray(parsedData)) {
        return parsedData;
      }
    } catch (parseError) {
      console.error('Failed to parse AI response, using fallback');
    }

    // Fallback if AI response is invalid
    const fallbackVariations = [
      `${fallbackTasks}`,
      `Code review and planning for ${context.allProjects[0] || 'project'}`,
      `Documentation and testing activities`,
      `Bug investigation and technical research`,
      `Team collaboration and code review`,
      `Refactoring and optimization work`,
    ];
    
    let fallbackIndex = 0;
    
    return dailyData.map((day) => ({
      date: format(new Date(day.date), 'MMM dd, yyyy'),
      tasks:
        day.commits.length > 0
          ? day.commits.join('; ')
          : fallbackVariations[fallbackIndex++ % fallbackVariations.length],
      totalCommits: day.totalCommits,
      projects: day.projects.join(', ') || context.allProjects.join(', ') || 'N/A',
    }));
  } catch (error) {
    console.error('Error calling AI API:', error);
    // Fallback without AI
    const fallbackVariations = [
      `${fallbackTasks}`,
      `Code review and planning for ${context.allProjects[0] || 'project'}`,
      `Documentation and testing activities`,
      `Bug investigation and technical research`,
      `Team collaboration and code review`,
      `Refactoring and optimization work`,
    ];
    
    let fallbackIndex = 0;
    
    return dailyData.map((day) => ({
      date: format(new Date(day.date), 'MMM dd, yyyy'),
      tasks:
        day.commits.length > 0
          ? day.commits.join('; ')
          : fallbackVariations[fallbackIndex++ % fallbackVariations.length],
      totalCommits: day.totalCommits,
      projects: day.projects.join(', ') || context.allProjects.join(', ') || 'N/A',
    }));
  }
}
