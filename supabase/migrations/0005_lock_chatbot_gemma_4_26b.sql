alter table public.chatbot_prompts
alter column model_name set default 'gemma-4-26b-a4b-it';

update public.chatbot_prompts
set model_name = 'gemma-4-26b-a4b-it'
where model_name is distinct from 'gemma-4-26b-a4b-it';
